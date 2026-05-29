"use client"

import Image from "next/image"

import { useContext, useEffect, useRef } from "react"
import Licenses from "../svg/license"
import { ConfigContext } from "@/context/config"
import Link from "next/link"
import PuzzlesMenu from "./PuzzlesMenu"

export const DONATE_URL = "https://www.paypal.com/donate/?hosted_button_id=S8SWJBNYZ2WFW"

export default function Nav() {
    const configContext = useContext(ConfigContext)

    const [openedMenu, setOpenedMenu] = configContext.openedMenu

    const topLinksRef = useRef<HTMLDivElement>(null)
    const menuRef = useRef<HTMLDivElement>(null)

    interface BotLinks {
        label: string,
        href: string,
        icon: (props: {className: string}) => React.ReactNode,
    }

    const botLinks: BotLinks[] = [
        { label: "Settings", href: "/settings", icon: (props: {className: string}) =>
            <svg className={props.className} width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.07-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.74,8.87 C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.8,11.69,4.8,12s0.02,0.64,0.07,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54 c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.47-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z"/>
            </svg>
        },
        { label: "Attributions", href: "/attributions", icon: (props: {className: string}) => <Licenses class={props.className} /> },
    ]

    function closeMenu() {
        setOpenedMenu(null)
    }

    useEffect(() => {
        function handleClick(e: MouseEvent) {
            if (
                !menuRef.current?.contains(e.target as Node)
                &&
                !topLinksRef.current?.contains(e.target as Node)
            ) {
                closeMenu()
            }
        }

        document.addEventListener('mousedown', handleClick)

        return () => document.removeEventListener('mousedown', handleClick)
    }, [])

    return (
        <nav className="flex flex-col navTop:h-screen navTop:w-max w-screen relative">
            <div className="navTop:pt-1 navTop:pb-6 navTop:h-full w-full overflow-y-auto bg-backgroundBox flex navTop:flex-col flex-row justify-between select-none navTop:items-start items-stretch">
                <div ref={topLinksRef} className="flex navTop:flex-col flex-row">
                    <Link draggable={false} onClick={() => setOpenedMenu(null)} onMouseEnter={() => setOpenedMenu(null)} href="/analyze" className="flex flex-row gap-1 font-extrabold text-xl navTop:px-6 navTop:py-3 p-1.5 transition-colors hover:bg-backgroundBoxHover hover:text-foregroundHighlighted">
                        <Image draggable={false} height={30} width={30} alt="logo" src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/logo-new.png`} className="navTop:mt-[-2px]" />
                        <div className="h-fit w-fit reduceNav:block hidden font-display whitespace-nowrap">The Chess<span className="text-sm font-light"> Room</span></div>
                    </Link>
                    <Link draggable={false} onClick={() => setOpenedMenu(null)} href="/analyze" className="text-lg outline-none font-bold navTop:px-6 navTop:py-2.5 p-1.5 hover:bg-backgroundBoxHover hover:text-foregroundHighlighted transition-colors flex flex-row gap-2 group">
                        <Image draggable={false} height={30} width={30} alt="Analyze" src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/logo.svg`} className="transition-colors opacity-70 group-hover:opacity-100" />
                        <div className="h-fit w-fit reduceNav:block hidden">Analyze</div>
                    </Link>
                    <Link draggable={false} onClick={(e) => { setOpenedMenu(null); if (window.location.pathname === '/play') { e.preventDefault(); window.location.href = '/play' } }} href="/play" className="text-lg outline-none font-bold navTop:px-6 navTop:py-2.5 p-1.5 hover:bg-backgroundBoxHover hover:text-foregroundHighlighted transition-colors flex flex-row gap-2 group">
                        <Image draggable={false} height={30} width={30} alt="Play Bots" src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/standard.svg`} className="transition-colors opacity-70 group-hover:opacity-100" />
                        <div className="h-fit w-fit reduceNav:block hidden">Play Bots</div>
                    </Link>
                    <div onClick={() => setOpenedMenu(prev => prev === "puzzles" ? null : "puzzles")} onMouseEnter={() => setOpenedMenu("puzzles")} className="text-lg outline-none font-bold navTop:px-6 navTop:py-2.5 p-1.5 hover:bg-backgroundBoxHover hover:text-foregroundHighlighted transition-colors flex flex-row gap-2 group cursor-pointer">
                        <Image draggable={false} height={30} width={30} alt="Puzzles" src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/puzzle.svg`} className="transition-colors opacity-70 group-hover:opacity-100" />
                        <div className="h-fit w-fit reduceNav:block hidden">Puzzles</div>
                    </div>
                    <Link draggable={false} onClick={() => setOpenedMenu(null)} onMouseEnter={() => setOpenedMenu(null)} href="/wrapped" className="text-lg outline-none font-bold navTop:px-6 navTop:py-2.5 p-1.5 hover:bg-backgroundBoxHover hover:text-foregroundHighlighted transition-colors flex flex-row gap-2 group">
                        <svg height={30} width={30} viewBox="0 0 30 30" fill="none" xmlns="http://www.w3.org/2000/svg" className="transition-colors opacity-70 group-hover:opacity-100" aria-hidden="true">
                            <text x="15" y="22" textAnchor="middle" fontSize="20" className="fill-foreground">♛</text>
                        </svg>
                        <div className="h-fit w-fit reduceNav:block hidden">Wrapped</div>
                    </Link>
                </div>
                <div className="flex navTop:flex-col flex-row text-sm font-bold navTop:w-full navTop:h-fit">
                    {botLinks.map((link, i) => {
                        return (
                            <Link draggable={false} key={i} href={link.href} className="flex flex-row gap-2 h-full navTop:h-fit reduceNav:px-6 reduceNav:justify-start justify-center items-center navTop:py-2.5 p-2 group hover:bg-backgroundBoxHover text-foregroundGrey hover:text-foregroundHighlighted transition-colors">
                                <link.icon className="fill-foregroundGrey transition-colors group-hover:fill-foregroundHighlighted" />
                                <span className="reduceNav:block hidden">{link.label}</span>
                            </Link>
                        )
                    })}
                </div>
            </div>
            <div ref={menuRef} style={{display: openedMenu ? '' : 'none'}} className="navTop:h-full h-fit max-h-[calc(100vh-42px)] navTop:max-h-full z-[500] p-2 bg-backgroundBoxDarker absolute navTop:left-full top-full navTop:top-0 select-none navTop:w-fit w-fit min-w-[300px] overflow-y-auto border-l border-border shadow-2xl">
                <PuzzlesMenu hidden={openedMenu !== 'puzzles'} />
            </div>
        </nav>
    )
}