export default function ChevronIcon({ size = 24, className = "", direction = "right" as "right" | "down" }: { size?: number; className?: string; direction?: "right" | "down" }) {
    const rotation = direction === "down" ? 90 : 0
    return (
        <svg
            className={className}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="currentColor"
            xmlns="http://www.w3.org/2000/svg"
            style={{ transform: `rotate(${rotation}deg)`, transition: "transform 0.2s" }}
        >
            <path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" />
        </svg>
    )
}
