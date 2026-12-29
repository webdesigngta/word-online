/** Turns converter notes into something a person can act on. Style-name notices do not affect the result, so they are dropped. */
export function docxNotes(messages: ReadonlyArray<{ message: string }>): string[] {
  const notes = messages
    .map(({ message }) => message)
    .filter((message) => !/unrecogni[sz]ed (paragraph|run|table) style/i.test(message))
    .map((message) => (/unrecogni[sz]ed element|ignored/i.test(message) ? 'Some advanced Word features in this file could not be carried over.' : message));
  return [...new Set(notes)];
}
