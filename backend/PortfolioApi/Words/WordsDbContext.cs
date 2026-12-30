using Microsoft.EntityFrameworkCore;

namespace PortfolioApi.Words;

public class Word
{
    public int Id { get; set; }
    public required string Text { get; set; }
    public required string Definition { get; set; }
    public string? Note { get; set; }
    public string? Source { get; set; }
    public DateOnly PublishedOn { get; set; }
}

public class WordOfTheDay
{
    public const int SingleRowId = 1;

    public int Id { get; set; } = SingleRowId;
    public int WordId { get; set; }
    public Word Word { get; set; } = null!;
    public DateOnly Date { get; set; }
}

public class WordsDbContext(DbContextOptions<WordsDbContext> options) : DbContext(options)
{
    public DbSet<Word> Words => Set<Word>();
    public DbSet<WordOfTheDay> WordOfTheDay => Set<WordOfTheDay>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Word>().Property(w => w.Id).ValueGeneratedNever();
        modelBuilder.Entity<Word>().HasIndex(w => new { w.PublishedOn, w.Id });
        modelBuilder.Entity<WordOfTheDay>().Property(w => w.Id).ValueGeneratedNever();
    }
}
