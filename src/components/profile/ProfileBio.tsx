"use client";

interface ProfileBioProps {
  bio: string | null;
  isOwner: boolean;
  onEdit?: () => void;
}

export default function ProfileBio({ bio, isOwner, onEdit }: ProfileBioProps) {
  if (!bio && !isOwner) return null;

  return (
    <section className="px-6 my-10">
      <h3
        className="text-[11px] uppercase tracking-[2px] mb-3"
        style={{ color: "#888", fontFamily: "var(--font-mono)" }}
      >
        About
      </h3>
      {bio ? (
        <p
          className="text-[14px] leading-relaxed"
          style={{ color: "#CCC" }}
        >
          {bio}
        </p>
      ) : (
        <button
          onClick={onEdit}
          className="text-[13px] cursor-pointer bg-transparent border-none text-left"
          style={{ color: "#666", fontFamily: "var(--font-body)" }}
        >
          + Add a short bio so people know what kind of rooms light you up
        </button>
      )}
    </section>
  );
}
