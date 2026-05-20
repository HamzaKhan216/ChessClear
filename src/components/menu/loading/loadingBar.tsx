export default function LoadingBar(props: { progress: number, transitionTime: number }) {
    return (
        <div className="w-full h-1 rounded-borderRoundness bg-backgroundBoxBoxDisabled overflow-hidden relative">
            <div
                className="absolute left-0 top-0 h-full bg-backgroundBoxBoxHighlighted rounded-borderRoundness"
                style={{ width: `${props.progress}%`, transition: `width ${props.transitionTime}ms linear` }}
            />
        </div>
    )
}