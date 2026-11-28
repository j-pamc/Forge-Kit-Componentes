'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import { Skeleton } from '@forgekc/react';
import type { ModePreviewProps, PreviewProps } from './previews/shell';

/** A small, token-based placeholder shown while a preview chunk loads. */
function PreviewLoading() {
  return (
    <div className="site-preview">
      <div className="site-preview__surface">
        <Skeleton variant="text" />
      </div>
    </div>
  );
}

// One chunk per component: a page only downloads the preview it actually shows.
const ButtonPreview = dynamic(() => import('./previews/button'), { loading: PreviewLoading });
const CheckboxPreview = dynamic(() => import('./previews/checkbox'), { loading: PreviewLoading });
const ColorPickerPreview = dynamic(() => import('./previews/color-picker'), { loading: PreviewLoading });
const DatePickerPreview = dynamic(() => import('./previews/date-picker'), { loading: PreviewLoading });
const FileUploadPreview = dynamic(() => import('./previews/file-upload'), { loading: PreviewLoading });
const FormPreview = dynamic(() => import('./previews/form'), { loading: PreviewLoading });
const FormFieldPreview = dynamic(() => import('./previews/form-field'), { loading: PreviewLoading });
const InplaceEditPreview = dynamic(() => import('./previews/inplace-edit'), { loading: PreviewLoading });
const InputPreview = dynamic(() => import('./previews/input'), { loading: PreviewLoading });
const NumberInputPreview = dynamic(() => import('./previews/number-input'), { loading: PreviewLoading });
const OTPInputPreview = dynamic(() => import('./previews/otp-input'), { loading: PreviewLoading });
const RadioPreview = dynamic(() => import('./previews/radio'), { loading: PreviewLoading });
const RatingPreview = dynamic(() => import('./previews/rating'), { loading: PreviewLoading });
const RichTextEditorPreview = dynamic(() => import('./previews/rich-text-editor'), { loading: PreviewLoading });
const SelectPreview = dynamic(() => import('./previews/select'), { loading: PreviewLoading });
const SliderPreview = dynamic(() => import('./previews/slider'), { loading: PreviewLoading });
const SwitchPreview = dynamic(() => import('./previews/switch'), { loading: PreviewLoading });
const TagsInputPreview = dynamic(() => import('./previews/tags-input'), { loading: PreviewLoading });
const ThemeSwitcherPreview = dynamic(() => import('./previews/theme-switcher'), { loading: PreviewLoading });
const TimePickerPreview = dynamic(() => import('./previews/time-picker'), { loading: PreviewLoading });
const TransferListPreview = dynamic(() => import('./previews/transfer-list'), { loading: PreviewLoading });
const CodePreview = dynamic(() => import('./previews/code'), { loading: PreviewLoading });
const HeadingPreview = dynamic(() => import('./previews/heading'), { loading: PreviewLoading });
const KbdPreview = dynamic(() => import('./previews/kbd'), { loading: PreviewLoading });
const LinkPreview = dynamic(() => import('./previews/link'), { loading: PreviewLoading });
const TextPreview = dynamic(() => import('./previews/text'), { loading: PreviewLoading });
const AvatarPreview = dynamic(() => import('./previews/avatar'), { loading: PreviewLoading });
const BadgePreview = dynamic(() => import('./previews/badge'), { loading: PreviewLoading });
const CardPreview = dynamic(() => import('./previews/card'), { loading: PreviewLoading });
const ChipPreview = dynamic(() => import('./previews/chip'), { loading: PreviewLoading });
const DividerPreview = dynamic(() => import('./previews/divider'), { loading: PreviewLoading });
const ImagePreview = dynamic(() => import('./previews/image'), { loading: PreviewLoading });
const ListGroupPreview = dynamic(() => import('./previews/list-group'), { loading: PreviewLoading });
const AccordionPreview = dynamic(() => import('./previews/accordion'), { loading: PreviewLoading });
const CarouselPreview = dynamic(() => import('./previews/carousel'), { loading: PreviewLoading });
const ChartsPreview = dynamic(() => import('./previews/charts'), { loading: PreviewLoading });
const FlowPreview = dynamic(() => import('./previews/flow'), { loading: PreviewLoading });
const HierarchyPreview = dynamic(() => import('./previews/hierarchy'), { loading: PreviewLoading });
const PipelinePreview = dynamic(() => import('./previews/pipeline'), { loading: PreviewLoading });
const TimelinePreview = dynamic(() => import('./previews/timeline'), { loading: PreviewLoading });
const AlertPreview = dynamic(() => import('./previews/alert'), { loading: PreviewLoading });
const CookieBannerPreview = dynamic(() => import('./previews/cookie-banner'), { loading: PreviewLoading });
const EmptyStatePreview = dynamic(() => import('./previews/empty-state'), { loading: PreviewLoading });
const ErrorBoundaryPreview = dynamic(() => import('./previews/error-boundary'), { loading: PreviewLoading });
const NotificationCenterPreview = dynamic(() => import('./previews/notification-center'), { loading: PreviewLoading });
const ProgressPreview = dynamic(() => import('./previews/progress'), { loading: PreviewLoading });
const SessionTimeoutPreview = dynamic(() => import('./previews/session-timeout'), { loading: PreviewLoading });
const SkeletonPreview = dynamic(() => import('./previews/skeleton'), { loading: PreviewLoading });
const ToastPreview = dynamic(() => import('./previews/toast'), { loading: PreviewLoading });
const CommandPreview = dynamic(() => import('./previews/command'), { loading: PreviewLoading });
const DialogPreview = dynamic(() => import('./previews/dialog'), { loading: PreviewLoading });
const DropdownMenuPreview = dynamic(() => import('./previews/dropdown-menu'), { loading: PreviewLoading });
const PopoverPreview = dynamic(() => import('./previews/popover'), { loading: PreviewLoading });
const ShortcutPanelPreview = dynamic(() => import('./previews/shortcut-panel'), { loading: PreviewLoading });
const BreadcrumbPreview = dynamic(() => import('./previews/breadcrumb'), { loading: PreviewLoading });
const MenubarPreview = dynamic(() => import('./previews/menubar'), { loading: PreviewLoading });
const NavPreview = dynamic(() => import('./previews/nav'), { loading: PreviewLoading });
const NavbarPreview = dynamic(() => import('./previews/navbar'), { loading: PreviewLoading });
const PaginationPreview = dynamic(() => import('./previews/pagination'), { loading: PreviewLoading });
const ScrollspyPreview = dynamic(() => import('./previews/scrollspy'), { loading: PreviewLoading });
const SidebarPreview = dynamic(() => import('./previews/sidebar'), { loading: PreviewLoading });
const StepperPreview = dynamic(() => import('./previews/stepper'), { loading: PreviewLoading });
const TabsPreview = dynamic(() => import('./previews/tabs'), { loading: PreviewLoading });
const ToolbarPreview = dynamic(() => import('./previews/toolbar'), { loading: PreviewLoading });
const TreePreview = dynamic(() => import('./previews/tree'), { loading: PreviewLoading });
const AppShellPreview = dynamic(() => import('./previews/app-shell'), { loading: PreviewLoading });
const GridPreview = dynamic(() => import('./previews/grid'), { loading: PreviewLoading });
const ResizablePreview = dynamic(() => import('./previews/resizable'), { loading: PreviewLoading });
const ScrollAreaPreview = dynamic(() => import('./previews/scroll-area'), { loading: PreviewLoading });
const DataTablePreview = dynamic(() => import('./previews/data-table'), { loading: PreviewLoading });
const FileExplorerPreview = dynamic(() => import('./previews/file-explorer'), { loading: PreviewLoading });
const FilterBarPreview = dynamic(() => import('./previews/filter-bar'), { loading: PreviewLoading });
const GanttPreview = dynamic(() => import('./previews/gantt'), { loading: PreviewLoading });
const KanbanPreview = dynamic(() => import('./previews/kanban'), { loading: PreviewLoading });
const SchedulerPreview = dynamic(() => import('./previews/scheduler'), { loading: PreviewLoading });
const FallbackPreview = dynamic(() => import('./previews/fallback'), { loading: PreviewLoading });

const previews: Record<string, ComponentType<PreviewProps>> = {
  Button: ButtonPreview,
  Checkbox: CheckboxPreview,
  ColorPicker: ColorPickerPreview,
  DatePicker: DatePickerPreview,
  FileUpload: FileUploadPreview,
  Form: FormPreview,
  FormField: FormFieldPreview,
  InplaceEdit: InplaceEditPreview,
  Input: InputPreview,
  NumberInput: NumberInputPreview,
  OTPInput: OTPInputPreview,
  Radio: RadioPreview,
  Rating: RatingPreview,
  RichTextEditor: RichTextEditorPreview,
  Select: SelectPreview,
  Slider: SliderPreview,
  Switch: SwitchPreview,
  TagsInput: TagsInputPreview,
  ThemeSwitcher: ThemeSwitcherPreview,
  TimePicker: TimePickerPreview,
  TransferList: TransferListPreview,
  Code: CodePreview,
  Heading: HeadingPreview,
  Kbd: KbdPreview,
  Link: LinkPreview,
  Text: TextPreview,
  Avatar: AvatarPreview,
  Badge: BadgePreview,
  Card: CardPreview,
  Chip: ChipPreview,
  Divider: DividerPreview,
  Image: ImagePreview,
  ListGroup: ListGroupPreview,
  Accordion: AccordionPreview,
  Carousel: CarouselPreview,
  Charts: ChartsPreview,
  Flow: FlowPreview,
  Hierarchy: HierarchyPreview,
  Pipeline: PipelinePreview,
  Timeline: TimelinePreview,
  Alert: AlertPreview,
  CookieBanner: CookieBannerPreview,
  EmptyState: EmptyStatePreview,
  ErrorBoundary: ErrorBoundaryPreview,
  NotificationCenter: NotificationCenterPreview,
  Progress: ProgressPreview,
  SessionTimeout: SessionTimeoutPreview,
  Skeleton: SkeletonPreview,
  Toast: ToastPreview,
  Command: CommandPreview,
  Dialog: DialogPreview,
  DropdownMenu: DropdownMenuPreview,
  Popover: PopoverPreview,
  ShortcutPanel: ShortcutPanelPreview,
  Breadcrumb: BreadcrumbPreview,
  Menubar: MenubarPreview,
  Nav: NavPreview,
  Navbar: NavbarPreview,
  Pagination: PaginationPreview,
  Scrollspy: ScrollspyPreview,
  Sidebar: SidebarPreview,
  Stepper: StepperPreview,
  Tabs: TabsPreview,
  Toolbar: ToolbarPreview,
  Tree: TreePreview,
  AppShell: AppShellPreview,
  Grid: GridPreview,
  Resizable: ResizablePreview,
  ScrollArea: ScrollAreaPreview,
  DataTable: DataTablePreview,
  FileExplorer: FileExplorerPreview,
  FilterBar: FilterBarPreview,
  Gantt: GanttPreview,
  Kanban: KanbanPreview,
  Scheduler: SchedulerPreview,
};

// Modes whose Storybook args cannot describe the interface get their own chunk.
const ModeMenuClickPreview = dynamic(() => import('./previews/modes/menu-click'), { loading: PreviewLoading });
const ModeMenuContextPreview = dynamic(() => import('./previews/modes/menu-context'), { loading: PreviewLoading });
const ModeCheckboxGroupPreview = dynamic(() => import('./previews/modes/checkbox-group'), { loading: PreviewLoading });
const ModeRadioPreview = dynamic(() => import('./previews/modes/radio'), { loading: PreviewLoading });
const ModeFlowEditorPreview = dynamic(() => import('./previews/modes/flow-editor'), { loading: PreviewLoading });
const ModeButtonGroupPreview = dynamic(() => import('./previews/modes/button-group'), { loading: PreviewLoading });
const ModeSplitButtonPreview = dynamic(() => import('./previews/modes/split-button'), { loading: PreviewLoading });
const ModeCloseButtonPreview = dynamic(() => import('./previews/modes/close-button'), { loading: PreviewLoading });
const ModeTogglerPreview = dynamic(() => import('./previews/modes/toggler'), { loading: PreviewLoading });
const ModeAvatarGroupPreview = dynamic(() => import('./previews/modes/avatar-group'), { loading: PreviewLoading });
const ModeCollapsePreview = dynamic(() => import('./previews/modes/collapse'), { loading: PreviewLoading });
const ModeDataTablePreview = dynamic(() => import('./previews/modes/data-table'), { loading: PreviewLoading });
const GenericModePreview = dynamic(() => import('./previews/modes/generic'), { loading: PreviewLoading });

const modePreviews: Record<string, ComponentType<ModePreviewProps>> = {
  'menu-click': ModeMenuClickPreview,
  'menu-context': ModeMenuContextPreview,
  'checkbox-group': ModeCheckboxGroupPreview,
  'radio': ModeRadioPreview,
  'flow-editor': ModeFlowEditorPreview,
  'button-group': ModeButtonGroupPreview,
  'split-button': ModeSplitButtonPreview,
  'close-button': ModeCloseButtonPreview,
  'toggler': ModeTogglerPreview,
  'avatar-group': ModeAvatarGroupPreview,
  'collapse': ModeCollapsePreview,
  'data-table': ModeDataTablePreview,
};

/** A small live example for each public component. */
export function ComponentPreview(props: PreviewProps) {
  const Preview = previews[props.name] ?? FallbackPreview;
  return <Preview {...props} />;
}

/** One live example of a merged mode. */
export function ModePreview(props: ModePreviewProps) {
  const Preview = modePreviews[props.mode.preview ?? ''] ?? GenericModePreview;
  return <Preview {...props} />;
}
