/** Numbers shown on the dashboard. Edit here. */
export const DASH = {
  inDomain: 0.9, // shown as ~0.90
  outDomain: 0.58,
  outDomainRange: [0.55, 0.6] as [number, number],
  // results/robustness_table.csv (accuracy on the in-domain test clips, fixed threshold)
  robustness: [
    { key: 'clean', label: 'Clean', acc: 0.9898 },
    { key: 'blur', label: 'Blur', acc: 0.86735 },
    { key: 'dark', label: 'Dark', acc: 0.96939 },
    { key: 'low_res', label: 'Low-res', acc: 0.87755 },
    { key: 'jpeg', label: 'JPEG', acc: 0.98469 },
  ],
}
