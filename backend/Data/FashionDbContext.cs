using FashionShopAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace FashionShopAPI.Data;

public class FashionDbContext : DbContext
{
    public FashionDbContext(DbContextOptions<FashionDbContext> options) : base(options)
    {
    }

    public DbSet<Product> Products { get; set; } = null!;
    public DbSet<Category> Categories { get; set; } = null!;
    public DbSet<ProductImage> ProductImages { get; set; } = null!;
    public DbSet<ProductVariant> ProductVariants { get; set; } = null!;


    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Product>()
            .HasOne(p => p.Category)
            .WithMany(c => c.Products)
            .HasForeignKey(p => p.CategoryId);

        modelBuilder.Entity<ProductVariant>()
            .HasOne(v => v.Product)
            .WithMany(p => p.Variants)
            .HasForeignKey(v => v.ProductId);

        // Configure RowVersion for concurrency (Optimistic Locking)
        modelBuilder.Entity<Product>()
            .Property(p => p.RowVersion)
            .IsRowVersion();

        modelBuilder.Entity<ProductVariant>()
            .Property(v => v.RowVersion)
            .IsRowVersion();
            
        // Map AdditionalAttributesJson to jsonb in PostgreSQL
        modelBuilder.Entity<Product>()
            .Property(p => p.AdditionalAttributesJson)
            .HasColumnType("jsonb");
    }
}
