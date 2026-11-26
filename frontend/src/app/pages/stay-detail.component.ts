import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest, firstValueFrom } from 'rxjs';
import { ApiService, errorOf } from '../shared/api.service';
import { BookingStore } from '../shared/booking-store.service';
import { DateRangeComponent } from '../shared/date-range.component';
import { Hotel, Quote, StayOption } from '../shared/models';
import { PolicyComponent } from '../shared/policy.component';
import { EMAIL_RE, coverGradient } from '../shared/utils';

@Component({
  selector: 'app-stay-detail',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink, DateRangeComponent, PolicyComponent],
  template: `
    <div class="container page">
      <a routerLink="/stays" [queryParams]="{ checkIn: checkIn(), checkOut: checkOut() }" class="back">← All stays</a>

      @if (loading()) {
        <div class="skeleton" style="height:260px;margin-top:1rem"></div>
      } @else if (error()) {
        <div class="alert alert-bad" style="margin-top:1rem">{{ error() }}</div>
      } @else {
       @if (hotel(); as h) {
        <div class="layout">
          <section class="info rise">
            <div class="cover" [style.background]="cover(h.id)"><span>{{ h.location }}</span></div>
            <p class="eyebrow">{{ h.location }}</p>
            <h1>{{ h.name }}</h1>
            <p class="desc">{{ h.description }}</p>
            <h3>What is included</h3>
            <div class="chips">@for (a of h.amenities; track a) { <span class="chip">{{ a }}</span> }</div>
            <p class="muted small">{{ h.pricePerNight | currency:'INR':'symbol':'1.0-0' }} per night · check-in from 2:00 PM · check-out until 11:00 AM</p>
          </section>

          <aside class="panel card rise">
            <div class="field"><label>Your dates</label>
              <app-date-range [checkIn]="checkIn()" [checkOut]="checkOut()" (rangeChange)="changeDates($event)" /></div>

            @if (quote(); as q) {
              @if (q.availableRooms === 0) {
                <div class="alert alert-warn">Fully booked for these dates.</div>
                @if (alts().length) {
                  <div class="alts">
                    <p class="eyebrow">Smart Dates · open nearby</p>
                    @for (o of alts(); track o.checkIn) {
                      <button type="button" class="alt" (click)="changeDates(o)">
                        <span><b>{{ o.checkIn | date:'EEE d MMM' }} → {{ o.checkOut | date:'EEE d MMM' }}</b>
                          <small>{{ shiftLabel(o) }} · {{ o.availableRooms }} {{ o.availableRooms === 1 ? 'room' : 'rooms' }} left</small></span>
                        <em>{{ o.total | currency:'INR':'symbol':'1.0-0' }}</em>
                      </button>
                    }
                  </div>
                } @else { <p class="muted">Nothing open within 3 days either way. Try a different week.</p> }
              } @else {
                <div class="breakdown">
                  <div><span>{{ q.pricePerNight | currency:'INR':'symbol':'1.0-0' }} × {{ q.nights }} {{ q.nights === 1 ? 'night' : 'nights' }}</span><span>{{ q.total | currency:'INR':'symbol':'1.0-2' }}</span></div>
                  <div class="total"><span>Total to pay</span><span>{{ q.total | currency:'INR':'symbol':'1.0-2' }}</span></div>
                  @if (q.availableRooms <= 2) { <p class="scarce">Only {{ q.availableRooms }} {{ q.availableRooms === 1 ? 'room' : 'rooms' }} left for these dates.</p> }
                </div>

                <details class="terms" open>
                  <summary>Know before you pay: cancellation terms</summary>
                  <app-policy [policy]="q.policy" [total]="q.total" />
                </details>

                <form (ngSubmit)="confirm()" novalidate class="form">
                  <div class="field"><label for="n">Full name</label>
                    <input id="n" name="n" [(ngModel)]="name" autocomplete="name" [class.invalid]="fieldErrors()['guestName']" maxlength="100">
                    @if (fieldErrors()['guestName']) { <span class="err">{{ fieldErrors()['guestName'] }}</span> }</div>
                  <div class="field"><label for="e">Email</label>
                    <input id="e" name="e" type="email" [(ngModel)]="email" autocomplete="email" [class.invalid]="fieldErrors()['email']">
                    @if (fieldErrors()['email']) { <span class="err">{{ fieldErrors()['email'] }}</span> }</div>
                  @if (formError()) { <div class="alert alert-bad" role="alert">{{ formError() }}</div> }
                  <button class="btn btn-primary btn-block" type="submit" [disabled]="submitting()">
                    {{ submitting() ? 'Confirming…' : 'Confirm booking · ' + (q.total | currency:'INR':'symbol':'1.0-0') }}</button>
                  <p class="muted small center">No payment needed for this demo. You will get a reference to look up or cancel later.</p>
                </form>
              }
            } @else {
              <p class="muted">Choose check-in and check-out to see availability, your total and the cancellation terms.</p>
            }
          </aside>
        </div>
       }
      }
    </div>
  `,
  styles: [`
    .page { padding: 1.6rem 0 0; } .back { font-weight: 700; font-size: .9rem; text-decoration: none; color: var(--ink-2); }
    .layout { display: grid; grid-template-columns: 1.1fr .9fr; gap: 2.4rem; margin-top: 1.2rem; align-items: start; }
    .cover { height: 230px; border-radius: var(--radius); display: flex; align-items: flex-end; padding: 1.2rem; color: #fff; margin-bottom: 1.6rem; position: relative; overflow: hidden; }
    .cover::before { content: ''; position: absolute; right: -40px; top: -40px; width: 190px; height: 190px; border-radius: 50%; background: rgba(255,255,255,.18); }
    .cover span { font-family: var(--serif); font-style: italic; font-size: 2rem; position: relative; }
    h1 { font-size: clamp(2rem, 4vw, 3rem); margin: .4rem 0 .8rem; } .desc { font-size: 1.08rem; color: var(--ink-2); margin: 0 0 1.4rem; }
    h3 { font-size: 1.15rem; margin-bottom: .6rem; } .chips { display: flex; flex-wrap: wrap; gap: .45rem; } .small { font-size: .85rem; } .center { text-align: center; margin: 0; }
    .panel { position: sticky; z-index: 10; top: 86px; padding: 1.5rem; display: grid; gap: 1.1rem; border-color: var(--ink); box-shadow: 10px 12px 0 -2px rgba(23,33,29,.14); }
    .breakdown { display: grid; gap: .5rem; } .breakdown div { display: flex; justify-content: space-between; gap: 1rem; }
    .breakdown .total { border-top: 1.5px dashed var(--line); padding-top: .7rem; font-family: var(--serif); font-size: 1.4rem; font-weight: 700; }
    .scarce { margin: 0; color: var(--warn); font-weight: 700; font-size: .88rem; }
    .terms { background: var(--paper); border-radius: 14px; padding: .8rem 1rem; } .terms summary { cursor: pointer; font-weight: 700; margin-bottom: .6rem; }
    .form { display: grid; gap: .9rem; }
    .alts { display: grid; gap: .6rem; } .alts .eyebrow { margin: 0; }
    .alt { display: flex; justify-content: space-between; align-items: center; gap: 1rem; text-align: left; font: inherit; cursor: pointer; padding: .8rem 1rem; border-radius: 14px; border: 1.5px solid var(--line); background: #fff; }
    .alt:hover { border-color: var(--forest); background: rgba(31,61,51,.04); } .alt span { display: grid; } .alt small { color: var(--ink-2); } .alt em { font-style: normal; font-family: var(--serif); font-weight: 700; font-size: 1.1rem; }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } .panel { position: static; } }
  `]
})
export class StayDetailComponent {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private store = inject(BookingStore);

  readonly hotel = signal<Hotel | null>(null);
  readonly quote = signal<Quote | null>(null);
  readonly alts = signal<StayOption[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly checkIn = signal<string | null>(null);
  readonly checkOut = signal<string | null>(null);
  readonly submitting = signal(false);
  readonly formError = signal('');
  readonly fieldErrors = signal<Record<string, string>>({});
  name = '';
  email = '';
  cover = coverGradient;
  private id = 0;
  private seq = 0;

  constructor() {
    combineLatest([this.route.paramMap, this.route.queryParamMap])
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(([params, query]) => {
        this.id = Number(params.get('id'));
        this.checkIn.set(query.get('checkIn'));
        this.checkOut.set(query.get('checkOut'));
        this.load();
      });
  }

  shiftLabel(o: StayOption): string {
    const n = Math.abs(o.shiftDays);
    return `${n} ${n === 1 ? 'day' : 'days'} ${o.shiftDays < 0 ? 'earlier' : 'later'}`;
  }

  changeDates(r: { checkIn: string; checkOut: string }) {
    this.router.navigate([], { queryParams: { checkIn: r.checkIn, checkOut: r.checkOut }, queryParamsHandling: 'merge' });
  }

  async load() {
    const mine = ++this.seq;
    const ci = this.checkIn(), co = this.checkOut();
    this.loading.set(true);
    this.error.set('');
    this.quote.set(null);
    this.alts.set([]);
    this.formError.set('');
    try {
      if (!Number.isFinite(this.id) || this.id <= 0) throw new Error('bad id');
      const hotel = await firstValueFrom(this.api.hotel(this.id, ci, co));
      if (mine !== this.seq) return;
      this.hotel.set(hotel);
      if (ci && co) {
        const q = await firstValueFrom(this.api.quote(this.id, ci, co));
        if (mine !== this.seq) return;
        this.quote.set(q);
        if (q.availableRooms === 0) {
          const alts = await firstValueFrom(this.api.alternatives(this.id, ci, co));
          if (mine === this.seq) this.alts.set(alts);
        }
      }
    } catch (e) {
      if (mine === this.seq) {
        this.hotel.set(null);
        this.error.set(e instanceof Error ? 'We could not find that hotel.' : errorOf(e).message);
      }
    } finally {
      if (mine === this.seq) this.loading.set(false);
    }
  }

  private validate(): boolean {
    const f: Record<string, string> = {};
    if (!this.name.trim()) f['guestName'] = 'Name is required';
    if (!this.email.trim()) f['email'] = 'Email is required';
    else if (!EMAIL_RE.test(this.email.trim())) f['email'] = 'Enter a valid email address';
    this.fieldErrors.set(f);
    return Object.keys(f).length === 0;
  }

  async confirm() {
    const q = this.quote();
    if (!q || this.submitting() || !this.validate()) return;
    this.submitting.set(true);
    this.formError.set('');
    try {
      const booking = await firstValueFrom(this.api.book({
        hotelId: q.hotelId, guestName: this.name.trim(), email: this.email.trim(), checkIn: q.checkIn, checkOut: q.checkOut
      }));
      this.store.set(booking);
      await this.router.navigate(['/confirmation']);
    } catch (e) {
      const err = errorOf(e);
      this.fieldErrors.set(err.fields);
      this.formError.set(err.code === 'VALIDATION_FAILED' ? '' : err.message);
      if (err.code === 'SOLD_OUT') this.load(); // refresh availability + offer Smart Dates
    } finally {
      this.submitting.set(false);
    }
  }
}
