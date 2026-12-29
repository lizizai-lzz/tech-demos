/** 卡片堆叠首页 — 治疗前（含嵌套 Card 组件供规则命中） */

import { Card } from "@/components/ui/card";

export function SlopHome() {
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-md mx-auto space-y-4">
        <Card className="p-5 shadow-md">
          <Card className="bg-blue-50 border border-blue-100 p-4 mb-3">
            <span className="text-lg">✨</span>
            <h2 className="text-xl font-bold text-gray-900">Your AI Assistant</h2>
            <p className="text-gray-600 text-sm">Unlock your full potential seamlessly in one place</p>
          </Card>
          <div className="grid grid-cols-3 gap-3">
            {[
              { e: "📊", t: "Analytics", v: "2.4M views" },
              { e: "💡", t: "Ideas", v: "128 saved" },
              { e: "🔥", t: "Streak", v: "47 days" },
            ].map((item) => (
              <Card key={item.t} className="p-3 text-center shadow">
                <span className="text-2xl">{item.e}</span>
                <p className="font-semibold text-gray-800 text-sm">{item.t}</p>
                <p className="text-xs text-gray-500">{item.v}</p>
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 mt-1" />
              </Card>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <p className="text-gray-500 text-sm">Welcome back, Alex</p>
          <p className="text-2xl font-bold text-gray-900">Everything you need</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">98.7%</p>
        </Card>
      </div>
    </div>
  );
}