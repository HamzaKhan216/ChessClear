import { describeEvaluation, formatEvaluation, getEvaluationPercent } from "@/engine/evaluation"

export default function Evaluation(props: { size: number, white: boolean, advantage: string[], whiteMoving: boolean, navTop: boolean }) {
    const { size, white, advantage, whiteMoving, navTop } = props

    const percent = getEvaluationPercent(advantage, whiteMoving)
    const winning = white ? percent >= 50 : percent <= 50
    const displayAdvantage = formatEvaluation(advantage, whiteMoving)
    const description = describeEvaluation(advantage, whiteMoving)

    return (
        <div
            role="img"
            aria-label={description}
            title={description}
            style={{ [navTop ? "width" : "height"]: size }}
            className={`vertical:w-9 navTop:w-7 h-7 bg-evaluationBarBlack overflow-hidden flex ${navTop ? "flex-row" : "flex-col"} relative ${white ? (navTop ? "justify-start" : "justify-end") : (navTop ? "justify-end" : "justify-start")}`}
        >
            <div style={{ [navTop ? "width" : "height"]: `${percent}%`, transition: 'all 1.5s', willChange: 'height, width' }} className={`${navTop ? "h-full" : "w-full"} bg-evaluationBarWhite`} />
            <div className={`absolute h-full flex ${navTop ? "flex-row-reverse" : "flex-col"} items-center justify-between w-full vertical:py-2 navTop:py-1 navTop:px-0 px-1 vertical:text-xs navTop:text-[9px] text-[11px] font-bold`}>
                <div data-evaluation={displayAdvantage} style={{ opacity: !winning ? 100 : 0 }} className={`${white ? "text-foreground" : "text-background"}`}>{displayAdvantage}</div>
                <div data-evaluation={displayAdvantage} style={{ opacity: winning ? 100 : 0 }} className={`${!white ? "text-foreground" : "text-background"}`}>{displayAdvantage}</div>
            </div>
        </div>
    )
}
