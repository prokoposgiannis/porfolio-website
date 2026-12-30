using System.ComponentModel.DataAnnotations;
using System.Security.Cryptography;
using System.Text;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace PortfolioApi.Words;

public class WordsOptions
{
    /// <summary>Folder with words.db and the images. In production it is a volume, so it survives deployments.</summary>
    public string DataPath { get; set; } = "Data/words";

    /// <summary>Bearer token for the write endpoints. Set via user-secrets / env var; while empty, writes are rejected.</summary>
    public string? ApiKey { get; set; }
}

public record WordDto(int Id, string Word, string Definition, string? Note, string? Source, DateOnly PublishedOn)
{
    public static WordDto From(Word w) => new(w.Id, w.Text, w.Definition, w.Note, w.Source, w.PublishedOn);
}

public record WordPage(List<WordDto> Items, int Page, int PageSize, int Total, bool HasMore);

public record WordOfTheDayDto(WordDto Word, DateOnly Date);

public record PutWordRequest(
    [property: Required, MaxLength(200)] string Word,
    [property: Required, MaxLength(5000)] string Definition,
    DateOnly PublishedOn,
    [property: MaxLength(5000)] string? Note = null,
    [property: Url, MaxLength(1000)] string? Source = null);

public record PutWordOfTheDayRequest(int WordId, DateOnly Date);

public static class WordsEndpoints
{
    public const string RateLimitPolicy = "words";
    private const int RequestsPerMinute = 30;
    private const int MaxPageSize = 50;
    private const int MaxImageBytes = 2 * 1024 * 1024;

    // The publishing script sends many requests in a row, so a valid key has no limit.
    public static RateLimitPartition<string> RateLimit(HttpContext http) => HasValidApiKey(http)
        ? RateLimitPartition.GetNoLimiter("publisher")
        : RateLimitPartition.GetFixedWindowLimiter(
            http.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = RequestsPerMinute, Window = TimeSpan.FromMinutes(1) });

    public static void AddWords(this WebApplicationBuilder builder)
    {
        builder.Services.Configure<WordsOptions>(builder.Configuration.GetSection("Words"));
        builder.Services.AddDbContext<WordsDbContext>((services, options) =>
            options.UseSqlite($"Data Source={Path.Combine(DataPath(services), "words.db")}"));
    }

    public static async Task InitializeWordsAsync(this WebApplication app)
    {
        Directory.CreateDirectory(Path.Combine(DataPath(app.Services), "images"));
        using var scope = app.Services.CreateScope();
        await scope.ServiceProvider.GetRequiredService<WordsDbContext>().Database.EnsureCreatedAsync();
    }

    public static void MapWordsEndpoints(this IEndpointRouteBuilder app)
    {
        var words = app.MapGroup("/api/words").WithTags("Words")
            .RequireRateLimiting(RateLimitPolicy)
            .ProducesProblem(StatusCodes.Status429TooManyRequests);

        var read = words.MapGroup("");
        read.MapGet("/", GetWords).WithName("GetWords").WithSummary("Published words, newest first, up to 50 per page.").ProducesValidationProblem();
        read.MapGet("/today", GetToday).WithName("GetWordOfTheDay").WithSummary("The current word of the day.");
        read.MapGet("/{id:int}", GetWord).WithName("GetWord").WithSummary("One word.");
        read.MapGet("/{id:int}/image.jpg", GetImage).WithName("GetWordImage").WithSummary("The word's story image.");

        var write = words.MapGroup("")
            .AddEndpointFilter(RequireApiKey)
            .ProducesProblem(StatusCodes.Status401Unauthorized);
        write.MapPut("/{id:int}", PutWord).WithName("PutWord").WithSummary("Creates or replaces a word.").ProducesValidationProblem();
        write.MapPut("/{id:int}/image.jpg", PutImage).WithName("PutWordImage").WithSummary("Stores the word's story image.")
            .Accepts<byte[]>("image/jpeg")
            .WithMetadata(new RequestSizeLimitAttribute(MaxImageBytes));
        write.MapPut("/today", PutToday).WithName("PutWordOfTheDay").WithSummary("Sets the word of the day.");
    }

    private static async Task<Ok<WordPage>> GetWords(
        WordsDbContext db,
        CancellationToken ct,
        [Range(1, 1_000_000)] int page = 1,
        [Range(1, MaxPageSize)] int pageSize = MaxPageSize)
    {
        var total = await db.Words.CountAsync(ct);
        var words = await db.Words.AsNoTracking()
            .OrderByDescending(w => w.PublishedOn).ThenByDescending(w => w.Id)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .ToListAsync(ct);
        return TypedResults.Ok(new WordPage(words.Select(WordDto.From).ToList(), page, pageSize, total, page * pageSize < total));
    }

    private static async Task<Results<Ok<WordOfTheDayDto>, NotFound>> GetToday(WordsDbContext db, CancellationToken ct)
    {
        var today = await db.WordOfTheDay.AsNoTracking().Include(t => t.Word).FirstOrDefaultAsync(ct);
        return today is null ? TypedResults.NotFound() : TypedResults.Ok(new WordOfTheDayDto(WordDto.From(today.Word), today.Date));
    }

    private static async Task<Results<Ok<WordDto>, NotFound>> GetWord(int id, WordsDbContext db, CancellationToken ct)
    {
        var word = await db.Words.AsNoTracking().FirstOrDefaultAsync(w => w.Id == id, ct);
        return word is null ? TypedResults.NotFound() : TypedResults.Ok(WordDto.From(word));
    }

    private static Results<PhysicalFileHttpResult, NotFound> GetImage(int id, IServiceProvider services)
    {
        var path = ImagePath(services, id);
        return File.Exists(path) ? TypedResults.PhysicalFile(path, "image/jpeg") : TypedResults.NotFound();
    }

    private static async Task<Results<Ok<WordDto>, Created<WordDto>>> PutWord(
        int id, PutWordRequest request, WordsDbContext db, CancellationToken ct)
    {
        var word = await db.Words.FirstOrDefaultAsync(w => w.Id == id, ct);
        var isNew = word is null;
        if (word is null)
        {
            word = new Word { Id = id, Text = request.Word, Definition = request.Definition };
            db.Words.Add(word);
        }
        word.Text = request.Word;
        word.Definition = request.Definition;
        word.Note = request.Note;
        word.Source = request.Source;
        word.PublishedOn = request.PublishedOn;
        await db.SaveChangesAsync(ct);

        var dto = WordDto.From(word);
        return isNew ? TypedResults.Created($"/api/words/{id}", dto) : TypedResults.Ok(dto);
    }

    private static async Task<Results<NoContent, NotFound, ProblemHttpResult>> PutImage(
        int id, HttpRequest request, WordsDbContext db, IServiceProvider services, CancellationToken ct)
    {
        if (request.ContentType != "image/jpeg")
            return TypedResults.Problem("The image must be image/jpeg.", statusCode: StatusCodes.Status415UnsupportedMediaType);
        if (!await db.Words.AnyAsync(w => w.Id == id, ct)) return TypedResults.NotFound();

        // Written aside and moved, so a failed upload never leaves half an image.
        var path = ImagePath(services, id);
        var temporary = $"{path}.{Guid.NewGuid():N}.tmp";
        try
        {
            await using (var file = File.Create(temporary)) await request.Body.CopyToAsync(file, ct);
            File.Move(temporary, path, overwrite: true);
        }
        finally
        {
            File.Delete(temporary);
        }
        return TypedResults.NoContent();
    }

    private static async Task<Results<NoContent, NotFound>> PutToday(
        PutWordOfTheDayRequest request, WordsDbContext db, CancellationToken ct)
    {
        if (!await db.Words.AnyAsync(w => w.Id == request.WordId, ct)) return TypedResults.NotFound();

        var today = await db.WordOfTheDay.FirstOrDefaultAsync(ct);
        if (today is null) db.WordOfTheDay.Add(today = new WordOfTheDay());
        today.WordId = request.WordId;
        today.Date = request.Date;
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    private static async ValueTask<object?> RequireApiKey(EndpointFilterInvocationContext context, EndpointFilterDelegate next) =>
        HasValidApiKey(context.HttpContext)
            ? await next(context)
            : TypedResults.Problem(statusCode: StatusCodes.Status401Unauthorized);

    private static bool HasValidApiKey(HttpContext http)
    {
        var key = http.RequestServices.GetRequiredService<IOptionsMonitor<WordsOptions>>().CurrentValue.ApiKey;
        return !string.IsNullOrWhiteSpace(key) && CryptographicOperations.FixedTimeEquals(
            SHA256.HashData(Encoding.UTF8.GetBytes(http.Request.Headers.Authorization.ToString())),
            SHA256.HashData(Encoding.UTF8.GetBytes($"Bearer {key}")));
    }

    private static string DataPath(IServiceProvider services) => Path.GetFullPath(
        services.GetRequiredService<IOptions<WordsOptions>>().Value.DataPath,
        services.GetRequiredService<IWebHostEnvironment>().ContentRootPath);

    private static string ImagePath(IServiceProvider services, int id) =>
        Path.Combine(DataPath(services), "images", $"{id}.jpg");
}
