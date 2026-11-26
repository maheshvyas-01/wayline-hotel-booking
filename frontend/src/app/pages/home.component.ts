import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../shared/api.service';
import { DateRangeComponent } from '../shared/date-range.component';
import { DateRange } from '../shared/models';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, RouterLink, DateRangeComponent],
  template: `
    <section class="hero container">
      <div class="copy rise">
        <p class="eyebrow">Hotels · India</p>
        <h1>Book a stay that<br><em>actually exists</em> when you arrive.</h1>
        <p class="lede">Every booking comes with a reference you can verify, terms you can read before paying, and a plan B if your dates are full.</p>
      </div>

      <form class="search card rise" (ngSubmit)="search()" novalidate>
        <div class="field">
          <label for="loc">Where to?</label>
          <input id="loc" name="loc" list="cities" [(ngModel)]="location" autocomplete="off" placeholder="Mumbai, Goa, Jaipur…">
          <datalist id="cities">@for (c of locations(); track c) { <option [value]="c"></option> }</datalist>
        </div>
        <div class="field">
          <label>When?</label>
          <app-date-range [checkIn]="range().checkIn" [checkOut]="range().checkOut" (rangeChange)="range.set($event)" />
        </div>
        <button class="btn btn-primary" type="submit">Find stays</button>
        <a class="all" routerLink="/stays">or browse every hotel</a>
      </form>
    </section>

    <section class="container pillars">
      <article class="rise"><span>01</span><h3>Know your refund before you pay</h3><p>A plain timeline shows when a cancellation is free, half-refunded or final, with the exact rupee amounts.</p></article>
      <article class="rise"><span>02</span><h3>Smart Dates when it is full</h3><p>If your hotel is sold out, we instantly offer the nearest dates, same length of stay, that still have a room.</p></article>
      <article class="rise"><span>03</span><h3>A voucher, not a promise</h3><p>Your confirmation is a printable pass with a unique reference. Look it up or cancel any time with your email.</p></article>
    </section>
  `,
  styles: [`
    .hero { display: grid; grid-template-columns: 1.15fr .85fr; gap: 3rem; align-items: center; padding: 4.5rem 0 3rem; }
    h1 { font-size: clamp(2.3rem, 5vw, 3.9rem); margin: .8rem 0 1.1rem; } h1 em { color: var(--clay); font-style: italic; font-weight: 500; }
    .lede { font-size: 1.12rem; color: var(--ink-2); max-width: 34rem; margin: 0; }
    .search {  position: relative; z-index: 10; padding: 1.6rem; display: grid; gap: 1.1rem; box-shadow: 10px 12px 0 -2px rgba(23,33,29,.14); border-color: var(--ink); }
    .all { text-align: center; font-size: .9rem; font-weight: 600; color: var(--ink-2); }
    .pillars { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.4rem; padding-bottom: 1rem; }
    .pillars article { border-top: 2px solid var(--ink); padding-top: 1rem; }
    .pillars span { font-family: var(--serif); color: var(--clay); font-weight: 700; } .pillars h3 { font-size: 1.25rem; margin: .4rem 0 .5rem; } .pillars p { margin: 0; color: var(--ink-2); font-size: .96rem; }
    @media (max-width: 900px) { .hero { grid-template-columns: 1fr; padding-top: 2.5rem; gap: 2rem; } .pillars { grid-template-columns: 1fr; } }
  `]
})
export class HomeComponent implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  readonly locations = signal<string[]>([]);
  readonly range = signal<DateRange>({ checkIn: null, checkOut: null });
  location = '';

  ngOnInit() {
    this.api.locations().subscribe({ next: l => this.locations.set(l), error: () => { /* suggestions are optional */ } });
  }

  search() {
    const { checkIn, checkOut } = this.range();
    this.router.navigate(['/stays'], {
      queryParams: { location: this.location.trim() || null, checkIn, checkOut }
    });
  }
}
