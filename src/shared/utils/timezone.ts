import moment from "moment-timezone";
import { config } from "../../config";

const TZ = config.app.timezone;

export function getTodayDate(): string {
  return moment().tz(TZ).format("YYYY-MM-DD");
}

export function getTimestamp(): string {
  return moment().tz(TZ).format("YYYY-MM-DD HH:mm:ss");
}

export function getTimezoneOffset(): string {
  return moment().tz(TZ).format("Z");
}

export function now() {
  return moment().tz(TZ);
}

export function formatDate(date: Date | string | number, format = "YYYY-MM-DD HH:mm:ss"): string {
  return moment(date).tz(TZ).format(format);
}

export const API_DATETIME_FORMAT = "DD-MM-YYYY HH:mm:ss";

// Every Date in an API response is sent as IST "DD-MM-YYYY HH:mm:ss" (overrides Date.toJSON globally).
export function applyTimezone() {
  Date.prototype.toJSON = function (this: Date) {
    return isNaN(this.getTime()) ? (null as any) : moment(this).tz(TZ).format(API_DATETIME_FORMAT);
  };
}

export const API_DATE_FORMAT = "DD-MM-YYYY";

export function toApiDate(dbDate?: string | null): string | null {
  if (!dbDate) return null;
  const m = moment(dbDate, "YYYY-MM-DD", true);
  return m.isValid() ? m.format(API_DATE_FORMAT) : null;
}

export function fromApiDate(apiDate: string): string | null {
  const m = moment(apiDate, API_DATE_FORMAT, true);
  return m.isValid() ? m.format("YYYY-MM-DD") : null;
}

export const API_TIME_FORMAT = "HH:mm:ss";

export function toApiTime(value?: string | Date | null): string | null {
  if (!value) return null;
  const m = value instanceof Date ? moment(value).tz(TZ) : moment(value, ["HH:mm:ss.SSS", "HH:mm:ss", "HH:mm"], true);
  return m.isValid() ? m.format(API_TIME_FORMAT) : null;
}

export function fromApiTime(apiTime: string): string | null {
  const m = moment(apiTime, ["HH:mm", "HH:mm:ss"], true);
  return m.isValid() ? m.format("HH:mm:ss") : null;
}
