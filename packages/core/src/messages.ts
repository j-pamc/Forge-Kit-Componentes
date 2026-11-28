import { defaultMessages } from './messages.generated';

export { defaultMessages };

/** Every registered message key, for example `combobox.empty`. */
export type MessageKey = keyof typeof defaultMessages;

/** The keys of one namespace without the prefix: `MessagesOf<'combobox'>` has `empty`, `loading`, … */
export type MessagesOf<Namespace extends string> = {
  [Key in MessageKey as Key extends `${Namespace}.${infer Rest}` ? Rest : never]: string;
};

/**
 * The English defaults of one namespace, keyed without the prefix. Components use it as their
 * fallback layer: prop text → context text (`ForgeKCProvider texts`) → this registry.
 */
export function messagesFor<Namespace extends string>(namespace: Namespace): MessagesOf<Namespace> {
  const prefix = `${namespace}.`;
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(defaultMessages)) {
    if (key.startsWith(prefix)) result[key.slice(prefix.length)] = value;
  }
  return result as MessagesOf<Namespace>;
}
