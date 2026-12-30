using System.ComponentModel.DataAnnotations;
using System.Net;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.Extensions.Options;
using Resend;

namespace PortfolioApi.Contact;

public record ContactRequest(
    [property: Required, EmailAddress, MaxLength(254)] string Email,
    [property: Required, MinLength(1), MaxLength(5000)] string Message,
    [property: MaxLength(100)] string? Name = null,
    [property: MaxLength(500)] string? Website = null);

public class EmailOptions
{
    /// <summary>Sender, e.g. "John Prokopos &lt;noreply@giannisprokopos.com&gt;". Must be on a domain verified in Resend.</summary>
    public string From { get; set; } = "";

    /// <summary>Where new contact-form messages are delivered. Set via user-secrets / env var, not in the repo.</summary>
    public string? AdminTo { get; set; }

    /// <summary>Public site URL, used for images inside the emails (they must be publicly reachable).</summary>
    public string SiteUrl { get; set; } = "";
}

public static class ContactEndpoints
{
    public const string RateLimitPolicy = "contact";

    public static void MapContactEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/contact", SendAsync)
            .WithTags("Contact")
            .WithName("SendContactMessage")
            .WithSummary("Sends a thank-you email to the visitor and forwards the message to the site owner.")
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status429TooManyRequests)
            .ProducesProblem(StatusCodes.Status500InternalServerError)
            .ProducesProblem(StatusCodes.Status502BadGateway)
            .RequireRateLimiting(RateLimitPolicy);
    }

    private static async Task<Results<NoContent, ProblemHttpResult>> SendAsync(
        ContactRequest request,
        IResend resend,
        IOptions<EmailOptions> options,
        IWebHostEnvironment env,
        ILogger<ContactRequest> logger,
        CancellationToken ct)
    {
        // Hidden in the form, so only bots fill it in. Answering as if it was sent keeps them from adapting.
        if (!string.IsNullOrWhiteSpace(request.Website))
        {
            logger.LogInformation("Contact message ignored as spam");
            return TypedResults.NoContent();
        }

        var email = options.Value;
        if (string.IsNullOrWhiteSpace(email.AdminTo))
        {
            logger.LogError("Email:AdminTo is not configured; contact messages cannot be delivered");
            return TypedResults.Problem("The message could not be sent.", statusCode: StatusCodes.Status500InternalServerError);
        }

        var name = string.IsNullOrWhiteSpace(request.Name) ? "anonymous" : request.Name.Trim();

        try
        {
            var template = await File.ReadAllTextAsync(
                Path.Combine(env.ContentRootPath, "EmailTemplates", "thank-you.html"), ct);

            await resend.EmailSendAsync(new EmailMessage
            {
                From = email.From,
                To = request.Email,
                Subject = "Thank you for reaching out!",
                HtmlBody = template
                    .Replace("{{siteUrl}}", email.SiteUrl.TrimEnd('/'))
                    .Replace("{{name}}", WebUtility.HtmlEncode(name)),
            }, ct);

            await resend.EmailSendAsync(new EmailMessage
            {
                From = email.From,
                To = email.AdminTo,
                ReplyTo = request.Email,
                Subject = "New Message on the portfolio",
                HtmlBody = $"""
                    <div>
                      <h1>From {WebUtility.HtmlEncode(name)}: {WebUtility.HtmlEncode(request.Email)}</h1>
                      <p style="white-space:pre-wrap">{WebUtility.HtmlEncode(request.Message)}</p>
                    </div>
                    """,
            }, ct);
        }
        catch (ResendException ex)
        {
            logger.LogError(ex, "Sending contact email failed");
            return TypedResults.Problem("The message could not be sent.", statusCode: StatusCodes.Status502BadGateway);
        }

        return TypedResults.NoContent();
    }
}
