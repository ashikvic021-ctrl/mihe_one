"use client";
import { ActionCentre, GreetingBand, KpiRow, NextUpStrip } from "./top";
import { QuickLinks, WidgetGrid } from "./grid";

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <GreetingBand />
      <NextUpStrip />
      <ActionCentre />
      <KpiRow />
      <QuickLinks />
      <WidgetGrid />
    </div>
  );
}
