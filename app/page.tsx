"use client"
import dynamic from "next/dynamic"
const TradingApp = dynamic(() => import("./trading/TradingApp"), { ssr: false })
export default function Page() {
  return <TradingApp />
}
