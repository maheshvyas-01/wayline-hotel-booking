import { DatePipe } from '@angular/common';
import { Component, ElementRef, EventEmitter, HostListener, Input, Output, computed, inject, signal } from '@angular/core';
import { iso, nightsBetween, todayIso } from './utils';

interface Cell { iso: string; day: number; disabled: boolean; }
interface Month { first: Date; cells: (Cell | null)[]; }

/** Hand-built two-month range calendar: tap a check-in, then a check-out. Past days are disabled. */
@Component({
  selector: 'app-date-range',
  standalone: true,
  imports: [DatePipe],
  template: `
    <button type="button" class="trigger" [class.open]="open()" (click)="toggle($event)" aria-haspopup="dialog" [attr.aria-expanded]="open()">
      <span class="slot">
        <small>Check-in</small>
        <b>{{ checkIn ? (parse(checkIn) | date:'EEE, d MMM') : 'Add date' }}</b>
      </span>
      <span class="arrow" aria-hidden="true">→</span>
      <span class="slot">
        <small>Check-out</small>
        <b>{{ checkOut ? (parse(checkOut) | date:'EEE, d MMM') : 'Add date' }}</b>
      </span>
      @if (checkIn && checkOut) { <span class="nights">{{ nights() }} {{ nights() === 1 ? 'night' : 'nights' }}</span> }
    </button>

    @if (open()) {
      <div class="pop rise" role="dialog" aria-label="Choose dates" (click)="$event.stopPropagation()">
        <div class="head">
          <button type="button" class="nav" (click)="shift(-1)" [disabled]="atCurrentMonth()" aria-label="Previous month">‹</button>
          <span class="hint">{{ pendingStart() ? 'Now choose your check-out' : 'Choose your check-in' }}</span>
          <button type="button" class="nav" (click)="shift(1)" aria-label="Next month">›</button>
        </div>
        <div class="months">
          @for (m of months(); track m.first.getTime()) {
            <div class="month">
              <h4>{{ m.first | date:'MMMM y' }}</h4>
              <div class="dow"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div>
              <div class="grid" (mouseleave)="hover.set(null)">
                @for (c of m.cells; track $index) {
                  @if (c) {
                    <button type="button" class="day" [class]="dayClass(c.iso)" [disabled]="c.disabled"
                            (click)="pick(c.iso)" (mouseenter)="hover.set(c.iso)">{{ c.day }}</button>
                  } @else { <span></span> }
                }
              </div>
            </div>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    :host { position: relative; display: block; }
    .trigger { width: 100%; display: flex; align-items: center; gap: .9rem; text-align: left; font: inherit; cursor: pointer; padding: .55rem 1rem; border-radius: 14px; border: 1.5px solid var(--line); background: #fff; color: var(--ink); min-height: 58px; }
    .trigger:hover, .trigger.open { border-color: var(--forest); }
    .slot { display: grid; line-height: 1.25; } .slot small { font-size: .68rem; text-transform: uppercase; letter-spacing: .1em; color: var(--ink-2); font-weight: 700; } .slot b { font-size: .98rem; }
    .arrow { color: var(--clay); font-weight: 700; }
    .nights { margin-left: auto; background: var(--forest); color: var(--paper); font-size: .75rem; font-weight: 700; padding: .25rem .65rem; border-radius: 999px; white-space: nowrap; }
    .pop { position: absolute; z-index: 50; top: calc(100% + 10px); right: 0; background: var(--card); border: 1.5px solid var(--ink); border-radius: 20px; padding: 1.1rem 1.2rem 1.3rem; box-shadow: 10px 12px 0 -2px rgba(23,33,29,.14); width: max-content; max-width: calc(100vw - 32px); }
    .head { display: flex; align-items: center; justify-content: space-between; margin-bottom: .6rem; }
    .hint { font-size: .85rem; font-weight: 700; color: var(--clay); }
    .nav { width: 36px; height: 36px; border-radius: 50%; border: 1.5px solid var(--line); background: #fff; font-size: 1.3rem; line-height: 1; cursor: pointer; }
    .nav:hover:not(:disabled) { border-color: var(--forest); } .nav:disabled { opacity: .35; cursor: not-allowed; }
    .months { display: flex; gap: 1.8rem; }
    .month { width: 266px; } .month h4 { font-family: var(--serif); font-size: 1.05rem; margin: 0 0 .5rem; text-align: center; }
    .dow, .grid { display: grid; grid-template-columns: repeat(7, 1fr); }
    .dow span { text-align: center; font-size: .68rem; font-weight: 700; color: var(--ink-2); padding-bottom: .3rem; }
    .day { height: 38px; border: 0; background: transparent; font: inherit; font-size: .9rem; font-weight: 600; cursor: pointer; border-radius: 0; color: var(--ink); }
    .day:hover:not(:disabled):not(.start):not(.end) { background: var(--paper-2); border-radius: 50%; }
    .day:disabled { color: #b9b19f; text-decoration: line-through; cursor: not-allowed; }
    .day.mid { background: rgba(232,176,74,.28); }
    .day.start, .day.end { background: var(--forest); color: var(--paper); }
    .day.start { border-radius: 50% 0 0 50%; } .day.end { border-radius: 0 50% 50% 0; }
    .day.start.end { border-radius: 50%; }
    @media (max-width: 700px) { .months .month:nth-child(2) { display: none; } .month { width: min(266px, calc(100vw - 80px)); } .trigger { gap: .5rem; padding-inline: .8rem; } .nights { display: none; } }
  `]
})
export class DateRangeComponent {
  @Input() checkIn: string | null = null;
  @Input() checkOut: string | null = null;
  @Output() rangeChange = new EventEmitter<{ checkIn: string; checkOut: string }>();

  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private today = todayIso();
  readonly open = signal(false);
  readonly view = signal(this.startOfMonth(new Date()));
  readonly hover = signal<string | null>(null);
  readonly pendingStart = signal<string | null>(null);
  readonly months = computed<Month[]>(() => [this.build(this.view()), this.build(this.addMonths(this.view(), 1))]);

  parse = (s: string): Date => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  nights = () => (this.checkIn && this.checkOut ? nightsBetween(this.checkIn, this.checkOut) : 0);
  atCurrentMonth = () => this.view().getTime() <= this.startOfMonth(new Date()).getTime();

  @HostListener('document:click', ['$event'])
  onDocumentClick(e: Event) {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) this.open.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape() { this.open.set(false); }

  toggle(e: Event) {
    e.stopPropagation();
    const next = !this.open();
    this.open.set(next);
    if (next) {
      this.pendingStart.set(null);
      this.hover.set(null);
      this.view.set(this.startOfMonth(this.checkIn ? this.parse(this.checkIn) : new Date()));
    }
  }

  shift(by: number) {
    const next = this.addMonths(this.view(), by);
    if (next.getTime() >= this.startOfMonth(new Date()).getTime()) this.view.set(next);
  }

  pick(day: string) {
    const start = this.pendingStart();
    if (!start || day <= start) { this.pendingStart.set(day); return; }
    this.rangeChange.emit({ checkIn: start, checkOut: day });
    this.pendingStart.set(null);
    this.open.set(false);
  }

  dayClass(day: string): string {
    const pending = this.pendingStart();
    const s = pending ?? this.checkIn;
    const e = pending ? this.hover() : this.checkOut;
    const parts: string[] = [];
    if (day === s) parts.push('start');
    if (e && day === e && e > (s ?? '')) parts.push('end');
    if (s && e && day > s && day < e) parts.push('mid');
    return parts.join(' ');
  }

  private startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }
  private addMonths(d: Date, n: number) { return new Date(d.getFullYear(), d.getMonth() + n, 1); }

  private build(first: Date): Month {
    const y = first.getFullYear(), m = first.getMonth();
    const lead = (first.getDay() + 6) % 7; // Monday-first
    const cells: (Cell | null)[] = Array.from({ length: lead }, () => null);
    for (let d = 1, n = new Date(y, m + 1, 0).getDate(); d <= n; d++) {
      const key = iso(new Date(y, m, d));
      cells.push({ iso: key, day: d, disabled: key < this.today });
    }
    return { first, cells };
  }
}
