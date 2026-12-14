using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;

namespace PortfolioApi.Data;

public class Project
{
    public int Id { get; set; }
    public int SortOrder { get; set; }
    public required string Slug { get; set; }
    public required string Title { get; set; }
    public required string Summary { get; set; }
    public List<string> FullDescription { get; set; } = [];
    public required string Tools { get; set; }
    public List<string> ImageUrls { get; set; } = []; // "/images/x.png" (served by the API) or absolute URLs
    public ProjectStatus Status { get; set; }
}

[JsonConverter(typeof(JsonStringEnumConverter<ProjectStatus>))]
public enum ProjectStatus
{
    [JsonStringEnumMemberName("active")] Active,
    [JsonStringEnumMemberName("discontinued")] Discontinued,
}

public class PortfolioDbContext(DbContextOptions<PortfolioDbContext> options) : DbContext(options)
{
    public DbSet<Project> Projects => Set<Project>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Project>().HasIndex(p => p.Slug).IsUnique();
        modelBuilder.Entity<Project>().Property(p => p.Status).HasConversion<string>();
    }
}
