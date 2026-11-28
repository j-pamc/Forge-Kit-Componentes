/**
 * Props that choose which view of a working component is on screen (the day, week or month of a scheduler, the scale of a
 * Gantt chart). A functional component has to be shown working, with its own controls to move between views, so a page
 * never renders one copy per value of these props.
 */
export const VIEW_PROPS: ReadonlySet<string> = new Set(['view', 'defaultView', 'scale', 'defaultScale', 'mode', 'defaultMode']);
