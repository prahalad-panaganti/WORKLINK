import { Pipe, PipeTransform } from '@angular/core';
import { parseUtc } from '../core/utils';

@Pipe({ name: 'fmtDate', standalone: true })
export class FmtDatePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    const d = parseUtc(value);
    return d ? d.toLocaleString() : '';
  }
}

/** Scheduled time is wall-clock text ("2026-12-05 10:00:00"), shown as-is in local format. */
@Pipe({ name: 'fmtScheduled', standalone: true })
export class FmtScheduledPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return '';
    const d = new Date(String(value).replace(' ', 'T'));
    return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  }
}
