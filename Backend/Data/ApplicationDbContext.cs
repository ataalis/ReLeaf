using Microsoft.EntityFrameworkCore;
using reLeaf.Models;
using System;

namespace reLeaf.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        // Kullanıcı tablosu - temel kullanıcı bilgilerini içerir
        public DbSet<User> Users { get; set; }

        // Medya tablosu - dosya yolları ve medya bilgilerini içerir
        public DbSet<Media> Media { get; set; }

        public DbSet<Observation> Observations { get; set; }

        // Etkinlikler tablosu - etkinlik detaylarını içerir
        public DbSet<Events> Events { get; set; }

        // Etkinlik katılımcıları tablosu - etkinliklere katılan kullanıcıları içerir
        public DbSet<EventParticipants> EventParticipants { get; set; }

        // Rozetler tablosu - kullanıcılara verilebilecek başarı rozetlerini içerir
        public DbSet<Badges> Badges { get; set; }

        // Kullanıcı rozetleri tablosu - hangi kullanıcının hangi rozetlere sahip olduğunu gösterir
        public DbSet<UserBadges> UserBadges { get; set; }

        // Etkinlik puanları tablosu - kullanıcıların etkinliklerde kazandığı puanları içerir
        public DbSet<EventPoints> EventPoints { get; set; }

        // Etkinlik yorumları tablosu - etkinliklere yapılan yorumları içerir
        public DbSet<EventComments> EventComments { get; set; }

        // Etkinlik yorum tepkileri tablosu - yorumlara verilen beğeni/beğenmeme tepkilerini içerir
        public DbSet<EventCommentReactions> EventCommentReactions { get; set; }

        // Kuruluşlar (belediye, STK, şirket) ve onların yöneticileri
        public DbSet<Organization> Organizations { get; set; }
        public DbSet<OrganizationMember> OrganizationMembers { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // EventParticipants için birleşik anahtar
            modelBuilder.Entity<EventParticipants>()
                .HasKey(ep => new { ep.EventId, ep.UserId });

            // User email benzersizlik kısıtlaması
            modelBuilder.Entity<User>()
                .HasIndex(u => u.Email)
                .IsUnique();

            // Media ve User ilişkileri
            modelBuilder.Entity<User>()
                .HasOne(u => u.ProfileMedia)
                .WithMany()
                .HasForeignKey(u => u.ProfileMediaId)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<Media>()
                .HasOne(m => m.User)
                .WithMany()
                .HasForeignKey(m => m.UserId)
                .OnDelete(DeleteBehavior.NoAction);

            modelBuilder.Entity<Media>()
                .HasOne(m => m.Event)
                .WithMany(e => e.MediaList)
                .HasForeignKey(m => m.EventId)
                .OnDelete(DeleteBehavior.SetNull);

            // Event ilişkileri
            modelBuilder.Entity<EventComments>()
                .HasOne(ec => ec.Event)
                .WithMany(e => e.Comments)
                .HasForeignKey(ec => ec.EventId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<EventComments>()
                .HasOne(ec => ec.User)
                .WithMany()
                .HasForeignKey(ec => ec.UserId)
                .OnDelete(DeleteBehavior.NoAction);

            modelBuilder.Entity<EventCommentReactions>()
                .HasOne(r => r.Comment)
                .WithMany(c => c.Reactions)
                .HasForeignKey(r => r.CommentId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<EventCommentReactions>()
                .HasOne(r => r.User)
                .WithMany()
                .HasForeignKey(r => r.UserId)
                .OnDelete(DeleteBehavior.NoAction);

            // Kullanıcı-yorum-tepki eşsizlik kısıtlaması
            modelBuilder.Entity<EventCommentReactions>()
                .HasIndex(r => new { r.CommentId, r.UserId })
                .IsUnique();

            // Kullanıcı-rozet eşsizlik kısıtlaması
            modelBuilder.Entity<UserBadges>()
                .HasIndex(ub => new { ub.UserId, ub.BadgeId })
                .IsUnique();

            // EventPoints ilişkileri
            modelBuilder.Entity<EventPoints>()
                .HasOne(ep => ep.User)
                .WithMany()
                .HasForeignKey(ep => ep.UserId)
                .OnDelete(DeleteBehavior.NoAction);

            modelBuilder.Entity<EventPoints>()
                .HasOne(ep => ep.Event)
                .WithMany()
                .HasForeignKey(ep => ep.EventId)
                .OnDelete(DeleteBehavior.Cascade);

            // EventParticipants ilişkileri
            modelBuilder.Entity<EventParticipants>()
                .HasOne(ep => ep.User)
                .WithMany()
                .HasForeignKey(ep => ep.UserId)
                .OnDelete(DeleteBehavior.NoAction);

            modelBuilder.Entity<EventParticipants>()
                .HasOne(ep => ep.Event)
                .WithMany(e => e.Participants)
                .HasForeignKey(ep => ep.EventId)
                .OnDelete(DeleteBehavior.Cascade);

            // Kuruluşlar
            modelBuilder.Entity<Organization>()
                .HasIndex(o => o.Slug)
                .IsUnique();

            modelBuilder.Entity<Organization>()
                .HasIndex(o => o.Type);

            modelBuilder.Entity<Organization>()
                .Property(o => o.CreatedAt)
                .HasDefaultValueSql("GETUTCDATE()");

            modelBuilder.Entity<OrganizationMember>()
                .HasKey(m => new { m.OrganizationId, m.UserId });

            modelBuilder.Entity<OrganizationMember>()
                .HasOne(m => m.Organization)
                .WithMany()
                .HasForeignKey(m => m.OrganizationId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<OrganizationMember>()
                .HasOne(m => m.User)
                .WithMany()
                .HasForeignKey(m => m.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<OrganizationMember>()
                .Property(m => m.JoinedAt)
                .HasDefaultValueSql("GETUTCDATE()");

            // Kuruluş silinirse etkinlikleri kişisel etkinlik olarak kalır
            modelBuilder.Entity<Events>()
                .HasOne(e => e.Organization)
                .WithMany()
                .HasForeignKey(e => e.OrganizationId)
                .OnDelete(DeleteBehavior.SetNull);

            // Tarih alanları için varsayılan değerler
            modelBuilder.Entity<User>()
                .Property(u => u.CreatedAt)
                .HasDefaultValueSql("GETDATE()");

            // Tarih UTC saklanır. Okurken UTC olarak işaretlenmezse JSON'a saat dilimi bilgisi
            // olmadan yazılır ve istemciler onu yerel saat sanıp 3 saat kaydırır.
            modelBuilder.Entity<Events>()
                .Property(e => e.EventDate)
                .HasConversion(v => v, v => DateTime.SpecifyKind(v, DateTimeKind.Utc));

            modelBuilder.Entity<Events>()
                .Property(e => e.CreatedAt)
                .HasDefaultValueSql("GETDATE()");

            modelBuilder.Entity<Media>()
                .Property(m => m.UploadedAt)
                .HasDefaultValueSql("GETDATE()");

            modelBuilder.Entity<Observation>()
                .HasOne(o => o.User)
                .WithMany()
                .HasForeignKey(o => o.UserId)
                .OnDelete(DeleteBehavior.NoAction);

            modelBuilder.Entity<Observation>()
                .HasOne(o => o.Event)
                .WithMany()
                .HasForeignKey(o => o.EventId)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<Observation>()
                .Property(o => o.UploadedAt)
                .HasDefaultValueSql("GETDATE()");

            modelBuilder.Entity<Observation>()
                .Property(o => o.AnalysisStatus)
                .HasMaxLength(20)
                .HasDefaultValue("Pending");

            modelBuilder.Entity<EventParticipants>()
                .Property(ep => ep.JoinedAt)
                .HasDefaultValueSql("GETDATE()");

            modelBuilder.Entity<UserBadges>()
                .Property(ub => ub.EarnedAt)
                .HasDefaultValueSql("GETDATE()");

            modelBuilder.Entity<EventPoints>()
                .Property(ep => ep.EarnedAt)
                .HasDefaultValueSql("GETDATE()");

            modelBuilder.Entity<EventComments>()
                .Property(ec => ec.CommentedAt)
                .HasDefaultValueSql("GETDATE()");

            modelBuilder.Entity<EventCommentReactions>()
                .Property(ecr => ecr.ReactedAt)
                .HasDefaultValueSql("GETDATE()");
        }
    }
} 