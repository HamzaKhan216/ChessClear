export default function PlayBotsIcon({ size = 24, className = "" }: { size?: number; className?: string }) {
    return (
        <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2.5a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6zm0 6.9c-2.2 0-3.9 1.7-3.9 3.9 0 1.4.7 2.6 1.7 3.4v2.1h4.4v-2.1c1-.8 1.7-2 1.7-3.4 0-2.2-1.7-3.9-3.9-3.9zm-3.5 10h7v1.5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V19.4z" />
        </svg>
    )
}
