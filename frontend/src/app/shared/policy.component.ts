import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, Input } from '@angular/core';
import { Policy } from './models';

/** "Clear Terms": shows exactly when refunds step down, and which step you are on right now. */
@Component({
  selector: 'app-policy',
  standalone: true,
  imports: [DatePipe, CurrencyPipe],
  template: `
    <div class="policy">
      <p class="lead">
        @if (policy.refundPercentNow === 100) { <b>Free cancellation</b> until {{ policy.freeUntil | date:'EEE, d MMM, h:mm a' }} }
        @else if (policy.refundPercentNow === 50) { <b>Half refund</b> if you cancel now, until {{ policy.partialUntil | date:'EEE, d MMM, h:mm a' }} }
        @else { <b>Non-refundable</b> from now on, check-in is under 24 hours away }
      </p>
      <ol>
        <li [class.now]="policy.refundPercentNow === 100" [class.past]="policy.refundPercentNow < 100">
          <i></i><div><b>100% refund</b><span>until {{ policy.freeUntil | date:'EEE, d MMM, h:mm a' }}</span></div>
          @if (total !== null) { <em>{{ total | currency:'INR':'symbol':'1.0-2' }}</em> }
        </li>
        <li [class.now]="policy.refundPercentNow === 50" [class.past]="policy.refundPercentNow < 50">
          <i></i><div><b>50% refund</b><span>until {{ policy.partialUntil | date:'EEE, d MMM, h:mm a' }}</span></div>
          @if (total !== null) { <em>{{ total / 2 | currency:'INR':'symbol':'1.0-2' }}</em> }
        </li>
        <li [class.now]="policy.refundPercentNow === 0">
          <i></i><div><b>No refund</b><span>from 24 hours before check-in</span></div>
          @if (total !== null) { <em>{{ 0 | currency:'INR':'symbol':'1.0-2' }}</em> }
        </li>
      </ol>
    </div>
  `,
  styles: [`
    .lead { margin: 0 0 .8rem; font-size: .95rem; }
    ol { list-style: none; margin: 0; padding: 0; display: grid; gap: .1rem; position: relative; }
    li { display: flex; align-items: center; gap: .8rem; padding: .55rem .7rem; border-radius: 12px; color: var(--ink-2); }
    li i { width: 12px; height: 12px; border-radius: 50%; border: 2px solid var(--line); background: var(--card); flex: none; }
    li div { display: grid; line-height: 1.3; } li b { color: var(--ink); font-size: .9rem; } li span { font-size: .8rem; }
    li em { margin-left: auto; font-style: normal; font-weight: 700; color: var(--ink); font-size: .9rem; }
    li.now { background: rgba(47,125,87,.12); } li.now i { background: var(--ok); border-color: var(--ok); box-shadow: 0 0 0 4px rgba(47,125,87,.2); }
    li.past { opacity: .5; } li.past b { text-decoration: line-through; }
  `]
})
export class PolicyComponent {
  @Input({ required: true }) policy!: Policy;
  @Input() total: number | null = null;
}
