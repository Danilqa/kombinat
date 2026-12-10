// A week names each day under its bar. A month is too narrow for that on a phone.
const MAX_CAPTIONED_DAYS = 7;

export function checkHasDayCaptions(dayCount: number): boolean {
  return dayCount <= MAX_CAPTIONED_DAYS;
}
