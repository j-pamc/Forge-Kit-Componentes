// Small demo-data module; imported only by the previews that use it.
const menuItems = [
  { id: 'edit', label: 'Edit project' },
  { id: 'duplicate', label: 'Duplicate' },
  { type: 'separator' as const, id: 'sep' },
  { id: 'delete', label: 'Delete', variant: 'danger' as const }
];

export { menuItems };
