/**
 * Entry @forgekc/react/charts (ADR-0006): Charts and Sparkline, kept out of the main entry because
 * most pages never draw a chart.
 */
export { Charts } from '../Charts';
export type { ChartsProps, ChartSeriesConfig, ChartType, ChartDatum, ChartExportFormat } from '../Charts';
/** @deprecated Use `Charts` with `compact` instead. */
export { Sparkline } from '../Sparkline';
export type { SparklineProps, SparklineType } from '../Sparkline';
