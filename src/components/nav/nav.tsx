"use client"

import Image from "next/image"
import Link from "next/link"

import { useContext, useEffect, useRef, useState, useCallback } from "react"
import { usePathname } from "next/navigation"
import Licenses from "../svg/license"
import { ConfigContext } from "@/context/config"

// ── Mobile Submenu Component ──
interface MobileSubmenuProps {
    label: string
    icon: React.ReactNode
    isOpen: boolean
    onToggle: () => void
    children: React.ReactNode
}

function MobileSubmenu({ label, icon, isOpen, onToggle, children }: MobileSubmenuProps) {
    return (
        <div className="flex flex-col">
            <div
                onClick={onToggle}
                className="flex flex-row items-center gap-4 px-6 py-4 text-lg font-bold text-foreground hover:bg-backgroundBoxHover hover:text-foregroundHighlighted transition-colors cursor-pointer"
            >
                {icon}
                <span className="flex-1">{label}</span>
                <svg
                    className={`w-5 h-5 fill-foregroundGrey transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`}
                    viewBox="0 0 24 24"
                >
                    <path d="M8 5l8 7-8 7" />
                </svg>
            </div>
            <div className={`overflow-hidden transition-all duration-200 ${isOpen ? 'max-h-96' : 'max-h-0'}`}>
                <div className="pl-6 pr-4 pb-2 flex flex-col gap-1 border-l-2 border-border ml-10">
                    {children}
                </div>
            </div>
        </div>
    )
}

// ── Hamburger Icon Component ──
function HamburgerIcon({ isOpen }: { isOpen: boolean }) {
    return (
        <div className="flex flex-col gap-[5px] items-center justify-center w-[22px] h-[22px]">
            <span className={`block w-full h-[2.5px] rounded-full bg-foreground transition-all duration-200 ${isOpen ? 'rotate-45 translate-y-[3.5px]' : ''}`} />
            <span className={`block w-full h-[2.5px] rounded-full bg-foreground transition-all duration-200 ${isOpen ? 'opacity-0' : ''}`} />
            <span className={`block w-full h-[2.5px] rounded-full bg-foreground transition-all duration-200 ${isOpen ? '-rotate-45 -translate-y-[3.5px]' : ''}`} />
        </div>
    )
}

import PuzzlesMenu from "./PuzzlesMenu"

export const DONATE_URL = "https://www.paypal.com/donate/?hosted_button_id=S8SWJBNYZ2WFW"

export default function Nav() {
    const configContext = useContext(ConfigContext)
    const pathname = usePathname()
    const isWrapped = pathname === "/wrapped" || pathname?.startsWith("/wrapped/") === true

    const [openedMenu, setOpenedMenu] = configContext.openedMenu
    const [mobileOpen, setMobileOpen] = useState(false)
    const [isMobile, setIsMobile] = useState(false)

    const topLinksRef = useRef<HTMLDivElement>(null)
    const menuRef = useRef<HTMLDivElement>(null)
    const mobileMenuRef = useRef<HTMLDivElement>(null)

    const NAV_TOP_BREAKPOINT = 516

    useEffect(() => {
        function check() {
            setIsMobile(window.innerWidth < NAV_TOP_BREAKPOINT)
        }
        check()
        window.addEventListener('resize', check)
        return () => window.removeEventListener('resize', check)
    }, [])

    interface BotLinks {
        label: string,
        href: string,
        icon: (props: { className: string }) => React.ReactNode,
    }

    const botLinks: BotLinks[] = [
        {
            label: "Settings", href: "/settings", icon: (props: { className: string }) =>
                <svg className={props.className} width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.07-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.74,8.87 C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.8,11.69,4.8,12s0.02,0.64,0.07,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54 c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.47-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z" />
                </svg>
        },
        { label: "Attributions", href: "/attributions", icon: (props: { className: string }) => <Licenses class={props.className} /> },
    ]

    function closeMenu() {
        setOpenedMenu(null)
    }

    const closeMobileNav = useCallback(() => {
        setMobileOpen(false)
        setOpenedMenu(null)
    }, [setOpenedMenu])

    useEffect(() => {
        if (isMobile) return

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
    }, [isMobile])

    useEffect(() => {
        function handleClick(e: MouseEvent) {
            if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
                setMobileOpen(false)
            }
        }

        if (mobileOpen) {
            document.addEventListener('mousedown', handleClick)
        }

        return () => document.removeEventListener('mousedown', handleClick)
    }, [mobileOpen])

    return (
        <>
        {isWrapped && (
            <Link
                href="/"
                aria-label="Back to home"
                className="fixed top-3 left-3 z-50 flex items-center gap-2 h-10 pl-3 pr-4 rounded-full bg-backgroundBox/90 backdrop-blur-md border border-border hover:border-accent/50 hover:bg-backgroundBoxHover text-foreground hover:text-foregroundHighlighted text-sm font-bold shadow-lg transition-all duration-200 group"
            >
                <svg className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 12H5" />
                    <polyline points="12 19 5 12 12 5" />
                </svg>
                <span className="hidden sm:inline">Back</span>
            </Link>
        )}
        <nav
            className={`flex flex-col navTop:h-screen navTop:w-max w-screen relative z-40 transition-transform duration-300 ease-in-out ${
                isWrapped
                    ? 'navTop:absolute navTop:left-0 navTop:top-0 navTop:-translate-x-full navTop:translate-y-0 -translate-y-full pointer-events-none'
                    : ''
            }`}
        >
            {/* ── Desktop / Mobile Top Bar ── */}
            <div className="navTop:pt-1 navTop:pb-6 navTop:h-full w-full overflow-y-auto bg-backgroundBox flex navTop:flex-col flex-row justify-between select-none navTop:items-start items-center min-h-[56px] navTop:min-h-0 border-b border-border navTop:border-b-0">
                <div ref={topLinksRef} className="flex navTop:flex-col flex-row">
                    {/* Logo — always visible */}
                    <Link draggable={false} onClick={() => closeMobileNav()} onMouseEnter={() => setOpenedMenu(null)} href="/" className="flex flex-row gap-2.5 items-center font-extrabold text-xl navTop:px-6 navTop:py-3 px-4 py-0 transition-colors hover:bg-backgroundBoxHover hover:text-foregroundHighlighted">
                        <Image draggable={false} height={30} width={30} alt="logo" src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/logo-new.png`} className="navTop:mt-[-2px] shrink-0" />
                        <div className="h-fit w-fit block navTop:hidden reduceNav:block font-display whitespace-nowrap">Chess<span className="text-sm font-light">Clear</span></div>
                    </Link>

                    {/* Desktop links — only show on non-mobile */}
                    {!isMobile && (
                        <div className="flex navTop:flex-col">
                            <Link draggable={false} onClick={() => { setOpenedMenu(null) }} href="/analyze" className="text-lg outline-none font-bold navTop:px-6 navTop:py-2.5 p-1.5 hover:bg-backgroundBoxHover hover:text-foregroundHighlighted transition-colors flex flex-row gap-2 group">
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
                    )}
                </div>

                {/* Desktop bottom links — only show on non-mobile */}
                {!isMobile && (
                    <div className="flex navTop:flex-col text-sm font-bold navTop:w-full navTop:h-fit">
                        {botLinks.map((link, i) => {
                            return (
                                <Link draggable={false} key={i} href={link.href} className="flex flex-row gap-2 h-full navTop:h-fit reduceNav:px-6 reduceNav:justify-start justify-center items-center navTop:py-2.5 p-2 group hover:bg-backgroundBoxHover text-foregroundGrey hover:text-foregroundHighlighted transition-colors">
                                    <link.icon className="fill-foregroundGrey transition-colors group-hover:fill-foregroundHighlighted" />
                                    <span className="reduceNav:block hidden">{link.label}</span>
                                </Link>
                            )
                        })}
                    </div>
                )}

                {/* ── Hamburger — only show on mobile ── */}
                {isMobile && (
                    <button
                        onClick={() => setMobileOpen(prev => !prev)}
                        className="flex items-center justify-center min-h-[44px] w-[50px] bg-backgroundBox hover:bg-backgroundBoxHover active:bg-backgroundBoxHover transition-colors outline-none cursor-pointer shrink-0"
                        aria-label={mobileOpen ? "Close menu" : "Open menu"}
                        aria-expanded={mobileOpen}
                    >
                        <HamburgerIcon isOpen={mobileOpen} />
                    </button>
                )}
            </div>

            {/* ── Mobile Drawer ── */}
            <div
                ref={mobileMenuRef}
                className={`navTop:hidden fixed top-0 right-0 h-full w-[300px] max-w-[85vw] z-50 bg-backgroundBox border-l border-border shadow-2xl transform transition-transform duration-300 ease-out ${mobileOpen ? 'translate-x-0' : 'translate-x-full'}`}
            >
                <div className="flex flex-col h-full overflow-y-auto">
                    {/* Mobile drawer header */}
                    <div className="px-5 pt-5 pb-4 border-b border-border flex flex-row items-center gap-3 bg-backgroundBoxDarker">
                        <Image draggable={false} height={38} width={38} alt="logo" src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/logo-new.png`} className="shrink-0" />
                        <div className="flex flex-col flex-1 min-w-0">
                            <span className="font-display text-lg font-bold text-foreground leading-tight">ChessClear</span>
                            <span className="text-xs text-foregroundGrey">Chess analysis platform</span>
                        </div>
                        <button
                            onClick={() => setMobileOpen(false)}
                            className="flex items-center justify-center w-9 h-9 rounded-full hover:bg-backgroundBoxHover transition-colors cursor-pointer shrink-0"
                            aria-label="Close menu"
                        >
                            <svg className="w-4 h-4 fill-foreground" viewBox="0 0 24 24">
                                <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                            </svg>
                        </button>
                    </div>

                    {/* Nav links */}
                    <div className="flex flex-col pt-3 pb-2">
                        <div className="px-6 pt-1 pb-2 text-[10px] font-bold text-foregroundGrey uppercase tracking-widest">Menu</div>
                        <Link draggable={false} onClick={closeMobileNav} href="/" className="flex flex-row items-center gap-4 px-6 py-3.5 text-base font-bold text-foreground hover:bg-backgroundBoxHover hover:text-foregroundHighlighted transition-colors">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="fill-foregroundGrey shrink-0">
                                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                                <polyline points="9 22 9 12 15 12 15 22" />
                            </svg>
                            Home
                        </Link>
                        <Link draggable={false} onClick={closeMobileNav} href="/analyze" className="flex flex-row items-center gap-4 px-6 py-3.5 text-base font-bold text-foreground hover:bg-backgroundBoxHover hover:text-foregroundHighlighted transition-colors">
                            <Image draggable={false} height={22} width={22} alt="" src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/logo.svg`} className="opacity-70 shrink-0" />
                            Analyze
                        </Link>
                        <Link draggable={false} onClick={closeMobileNav} href="/play" className="flex flex-row items-center gap-4 px-6 py-3.5 text-base font-bold text-foreground hover:bg-backgroundBoxHover hover:text-foregroundHighlighted transition-colors">
                            <Image draggable={false} height={22} width={22} alt="" src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/standard.svg`} className="opacity-70 shrink-0" />
                            Play Bots
                        </Link>
                        <MobileSubmenu
                            label="Puzzles"
                            icon={<Image draggable={false} height={22} width={22} alt="" src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/puzzle.svg`} className="opacity-70 shrink-0" />}
                            isOpen={openedMenu === 'puzzles'}
                            onToggle={() => setOpenedMenu(prev => prev === "puzzles" ? null : "puzzles")}
                        >
                            <Link
                                draggable={false}
                                onClick={() => { setMobileOpen(false); setOpenedMenu(null) }}
                                href="/puzzles"
                                className="flex flex-row items-center gap-3 px-4 py-3 text-sm font-bold text-foreground hover:text-foregroundHighlighted transition-colors"
                            >
                                <Image draggable={false} height={22} width={22} alt="" src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/puzzle.svg`} className="opacity-60 shrink-0" />
                                <span>Puzzles</span>
                            </Link>
                            <Link
                                draggable={false}
                                onClick={() => { setMobileOpen(false); setOpenedMenu(null) }}
                                href="/puzzles/blitz"
                                className="flex flex-row items-center gap-3 px-4 py-3 text-sm font-bold text-foreground hover:text-foregroundHighlighted transition-colors"
                            >
                                <span className="text-lg opacity-60 shrink-0">⚡</span>
                                <span>Puzzle Rush</span>
                            </Link>
                        </MobileSubmenu>
                        <Link draggable={false} onClick={closeMobileNav} href="/wrapped" className="flex flex-row items-center gap-4 px-6 py-3.5 text-base font-bold text-foreground hover:bg-backgroundBoxHover hover:text-foregroundHighlighted transition-colors">
                            <svg height={22} width={22} viewBox="0 0 30 30" fill="none" xmlns="http://www.w3.org/2000/svg" className="opacity-70 shrink-0" aria-hidden="true">
                                <text x="15" y="22" textAnchor="middle" fontSize="20" className="fill-foregroundGrey">♛</text>
                            </svg>
                            Wrapped
                        </Link>
                    </div>

                    <hr className="border-border mx-4" />

                    {/* Bottom links */}
                    <div className="flex flex-col pt-3 pb-4">
                        <div className="px-6 pt-1 pb-2 text-[10px] font-bold text-foregroundGrey uppercase tracking-widest">More</div>
                        <Link draggable={false} onClick={closeMobileNav} href="/settings" className="flex flex-row items-center gap-4 px-6 py-3 text-sm font-bold text-foregroundGrey hover:bg-backgroundBoxHover hover:text-foregroundHighlighted transition-colors">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="fill-foregroundGrey shrink-0">
                                <path d="M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.07-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.74,8.87 C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.8,11.69,4.8,12s0.02,0.64,0.07,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54 c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.47-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z" />
                            </svg>
                            Settings
                        </Link>
                        <Link draggable={false} onClick={closeMobileNav} href="/attributions" className="flex flex-row items-center gap-4 px-6 py-3 text-sm font-bold text-foregroundGrey hover:bg-backgroundBoxHover hover:text-foregroundHighlighted transition-colors">
                            <Licenses class="fill-foregroundGrey shrink-0" />
                            Attributions
                        </Link>
                    </div>
                </div>
            </div>

            {/* ── Mobile Overlay ── */}
            {mobileOpen && (
                <div
                    className="navTop:hidden fixed inset-0 z-40 bg-black/60"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            {/* ── Puzzles Submenu (desktop only) ── */}
            {!isMobile && <div ref={menuRef} style={{ display: openedMenu ? '' : 'none' }} className="navTop:h-full h-fit max-h-[calc(100vh-42px)] navTop:max-h-full z-[500] p-2 bg-backgroundBoxDarker absolute navTop:left-full top-full navTop:top-0 select-none navTop:w-fit w-fit min-w-[300px] overflow-y-auto border-l border-border shadow-2xl">
                <PuzzlesMenu hidden={openedMenu !== 'puzzles'} />
            </div>}
        </nav>
        </>
    )
}
