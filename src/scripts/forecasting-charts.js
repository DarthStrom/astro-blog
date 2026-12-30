import { quantile } from "d3-array";
import * as echarts from "echarts/core";
import { BarChart, LineChart, ScatterChart } from "echarts/charts";
import {
  GridComponent,
  TitleComponent,
  TooltipComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

echarts.use([
  BarChart,
  LineChart,
  ScatterChart,
  GridComponent,
  TitleComponent,
  TooltipComponent,
  CanvasRenderer,
]);

const cycleTimeDiv = "#cycleTime";
const monteCarloDiv = "#monteCarlo";

const completedItems = [
  { startedDate: new Date(2024, 11, 26), doneDate: new Date(2025, 0, 1) },
  { startedDate: new Date(2024, 11, 25), doneDate: new Date(2025, 0, 2) },
  { startedDate: new Date(2024, 11, 12), doneDate: new Date(2025, 0, 3) },
  { startedDate: new Date(2025, 0, 6), doneDate: new Date(2025, 0, 6) },
  { startedDate: new Date(2024, 11, 31), doneDate: new Date(2025, 0, 6) },
  { startedDate: new Date(2024, 11, 31), doneDate: new Date(2025, 0, 8) },
  { startedDate: new Date(2025, 0, 6), doneDate: new Date(2025, 0, 9) },
  { startedDate: new Date(2025, 0, 13), doneDate: new Date(2025, 0, 14) },
  { startedDate: new Date(2025, 0, 13), doneDate: new Date(2025, 0, 14) },
  { startedDate: new Date(2025, 0, 9), doneDate: new Date(2025, 0, 15) },
];
const earliestDate = new Date(
  Math.min(...completedItems.map((c) => c.doneDate))
);
const latestDate = new Date(Math.max(...completedItems.map((c) => c.doneDate)));

const getCycleTime = (item) => {
  return (item.doneDate - item.startedDate) / (1000 * 3600 * 24) + 1;
};

const eightyFifthCycle = quantile(completedItems, 0.85, getCycleTime);

const makeDateRange = (firstDate, lastDate) => {
  let result = {};

  let d = new Date(firstDate);
  while (d <= lastDate) {
    result[d] = 0;
    d.setDate(d.getDate() + 1);
  }
  return result;
};

const doneDateCounts = makeDateRange(earliestDate, latestDate);

for (let item of completedItems) {
  doneDateCounts[item.doneDate]++;
}

let simulatedDates = {};

const iterations = 1000;
const totalItemCount = 100;
for (let i = 0; i < iterations; i++) {
  // start each iteration by calculating the number of items left to complete
  let numItemsLeft = totalItemCount - completedItems.length;

  let simulationDay = new Date(latestDate);

  // loop through future dates until there is no more work to do
  while (numItemsLeft > 0) {
    // the first day of the simulation will be the day after the latest date of the completed work
    simulationDay.setDate(simulationDay.getDate() + 1);

    // pick a random day and get the throughput
    const randomItemIndex = Math.floor(Math.random() * completedItems.length);
    const randomDay = completedItems[randomItemIndex].doneDate;
    const throughput = doneDateCounts[randomDay];

    // and subtract the throughput for that day from the work items left
    numItemsLeft -= throughput;
  }

  // once the work is done for this iteration, increment the count for the number of times the simulation ended on that day
  simulatedDates[simulationDay] = (simulatedDates[simulationDay] || 0) + 1;
}

const histogramData = Object.entries(simulatedDates)
  .map(([dateString, occurrences]) => [new Date(dateString), occurrences])
  .toSorted((a, b) => a[0] - b[0]);

let counted = 0;
let eightyFifthCompletion;

for (let i = 0; counted <= iterations * 0.85; i++) {
  eightyFifthCompletion = histogramData[i][0];
  counted += histogramData[i][1];
}

const getTheme = (isDark) => ({
  ink: isDark ? "#e6edf3" : "#11141a",
  muted: isDark ? "#919ba6" : "#4d5868",
  border: isDark ? "#2b333f" : "#d5dce6",
  accent: isDark ? "#6ca8ff" : "#1d4ed8",
  panel: isDark ? "#161b22" : "#ffffff",
  fontSans:
    'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontMono:
    '"Fira Code", ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace',
});

const cycleEl = document.querySelector(cycleTimeDiv);
const monteEl = document.querySelector(monteCarloDiv);

if (cycleEl && monteEl) {
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const animationDuration = prefersReducedMotion ? 0 : 500;

  const cycleTimeChart = echarts.init(cycleEl);
  const monteCarloChart = echarts.init(monteEl);

  const applyTheme = (isDark) => {
    const t = getTheme(isDark);

    cycleTimeChart.setOption({
      backgroundColor: "transparent",
      title: {
        text: "Cycle Time",
        textStyle: {
          color: t.ink,
          fontFamily: t.fontMono,
          fontSize: 14,
          fontWeight: 600,
        },
      },
      xAxis: {
        axisLabel: {
          formatter: "{M}/{d}",
          color: t.muted,
          fontFamily: t.fontMono,
        },
        axisLine: { lineStyle: { color: t.border } },
        splitLine: { lineStyle: { color: t.border } },
        name: "Completion Date",
        nameGap: 35,
        nameLocation: "middle",
        nameTextStyle: { color: t.muted, fontFamily: t.fontSans },
        type: "time",
      },
      yAxis: {
        axisLabel: { color: t.muted, fontFamily: t.fontMono },
        axisLine: { lineStyle: { color: t.border } },
        splitLine: { lineStyle: { color: t.border } },
        name: "Elapsed Days",
        nameGap: 35,
        nameLocation: "middle",
        nameRotate: 90,
        nameTextStyle: { color: t.muted, fontFamily: t.fontSans },
      },
      series: [
        {
          type: "scatter",
          animationDuration,
          itemStyle: { color: t.accent },
          data: completedItems.map((c) => [c.doneDate, getCycleTime(c)]),
          tooltip: {
            valueFormatter: (value) => value + (value === 1 ? " day" : " days"),
          },
        },
        {
          type: "line",
          animationDuration,
          symbol: "none",
          lineStyle: { color: t.ink, type: "dashed", width: 1.5 },
          endLabel: {
            show: true,
            formatter: "85th percentile\n{@[1]} days or less",
            color: t.ink,
            fontFamily: t.fontMono,
            fontSize: 12,
            offset: [-125, -22],
          },
          data: [
            [earliestDate, eightyFifthCycle],
            [latestDate, eightyFifthCycle],
          ],
        },
      ],
      tooltip: {
        trigger: "item",
        backgroundColor: t.panel,
        borderColor: t.border,
        textStyle: { color: t.ink, fontFamily: t.fontMono },
      },
    });

    monteCarloChart.setOption({
      backgroundColor: "transparent",
      title: {
        text: `Monte Carlo Simulation (${iterations} runs)`,
        textStyle: {
          color: t.ink,
          fontFamily: t.fontMono,
          fontSize: 14,
          fontWeight: 600,
        },
      },
      xAxis: {
        axisLabel: {
          formatter: "{M}/{d}",
          hideOverlap: true,
          color: t.muted,
          fontFamily: t.fontMono,
        },
        axisLine: { lineStyle: { color: t.border } },
        splitLine: { lineStyle: { color: t.border } },
        name: "Completion Date",
        nameGap: 35,
        nameLocation: "middle",
        nameTextStyle: { color: t.muted, fontFamily: t.fontSans },
        type: "time",
      },
      yAxis: {
        axisLabel: { color: t.muted, fontFamily: t.fontMono },
        axisLine: { lineStyle: { color: t.border } },
        splitLine: { lineStyle: { color: t.border } },
        name: "Occurrences",
        nameGap: 35,
        nameLocation: "middle",
        nameRotate: 90,
        nameTextStyle: { color: t.muted, fontFamily: t.fontSans },
      },
      series: [
        {
          type: "bar",
          animationDuration,
          barWidth: "99%",
          itemStyle: { color: t.accent },
          label: {
            show: true,
            position: "top",
            color: t.muted,
            fontFamily: t.fontMono,
            fontSize: 10,
          },
          data: histogramData,
          tooltip: {
            formatter: (params) => params["value"][0].toDateString(),
          },
        },
        {
          type: "line",
          animationDuration,
          symbol: "none",
          lineStyle: { color: t.ink, type: "dashed", width: 1.5 },
          endLabel: {
            show: true,
            formatter: (params) =>
              "85th percentile\n" + params["value"][0].toDateString(),
            color: t.ink,
            fontFamily: t.fontMono,
            fontSize: 12,
          },
          data: [
            [eightyFifthCompletion, 0],
            [eightyFifthCompletion, Math.max(...histogramData.map((e) => e[1]))],
          ],
        },
      ],
      tooltip: {
        trigger: "item",
        backgroundColor: t.panel,
        borderColor: t.border,
        textStyle: { color: t.ink, fontFamily: t.fontMono },
      },
    });
  };

  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  applyTheme(darkQuery.matches);
  darkQuery.addEventListener("change", (event) => applyTheme(event.matches));

  window.addEventListener("resize", () => {
    cycleTimeChart.resize();
    monteCarloChart.resize();
  });
}
