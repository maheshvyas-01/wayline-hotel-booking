import { CurrencyPipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorOf } from '../shared/api.service';
import { DateRangeComponent } from '../shared/date-range.component';
import { DateRange, Hotel } from '../shared/models';
import { coverGradient } from '../shared/utils';

@Component({
  selector: 'app-stays',
  standalone: true,
  imports: [CurrencyPipe, FormsModule, RouterLink, DateRangeComponent],
  template: `
    <section class="container top">
      <p class="eyebrow">Stays</p>
      <h1>{{ headline() }}</h1>
      <form class="refine card" (ngSubmit)="apply()" novalidate>
        <div class="field"><label for="q">Location</label>
          <input id="q" name="q" [(ngModel)]="location" autocomplete="off" placeholder="Any city"></div>
        <div class="field"><label>Dates</label>
          <app-date-range [checkIn]="range().checkIn" [checkOut]="range().checkOut" (rangeChange)="range.set($event)" /></div>
        <button class="btn btn-primary" type="submit">Update</button>
      </form>
    </section>

    <section class="container list" aria-live="polite">
      @if (loading()) {
        @for (i of [1,2,3]; track i) { <div class="skeleton" style="height:190px"></div> }
      } @else if (error()) {
        <div class="alert alert-bad">{{ error() }} <button class="btn btn-ghost retry" (click)="load()">Try again</button></div>
      } @else if (hotels().length === 0) {
        <div class="empty card"><h3>No hotels match “{{ location }}”.</h3><p class="muted">Try another city or clear the location to see every stay.</p></div>
      } @else {
        @for (h of hotels(); track h.id) {
          <a class="hotel card rise" [routerLink]="['/stays', h.id]" [queryParams]="{ checkIn: range().checkIn, checkOut: range().checkOut }" [class.full]="h.availableRooms === 0">
            <div class="cover" [style.background]="cover(h.id)"><span>{{ h.location }}</span></div>
            <div class="body">
              <div class="row"><h3>{{ h.name }}</h3>
                @if (h.availableRooms === 0) { <span class="tag bad">Sold out</span> }
                @else if (h.availableRooms !== null && h.availableRooms <= 2) { <span class="tag warn">Only {{ h.availableRooms }} left</span> }
                @else if (h.availableRooms !== null) { <span class="tag ok">Available</span> }
              </div>
              <p class="desc">{{ h.description }}</p>
              <div class="chips">@for (a of h.amenities; track a) { <span class="chip">{{ a }}</span> }</div>
            </div>
            <div class="price">
              @if (h.totalForStay !== null) {
                <b>{{ h.totalForStay | currency:'INR':'symbol':'1.0-0' }}</b>
                <small>for {{ h.nights }} {{ h.nights === 1 ? 'night' : 'nights' }}</small>
                <small class="per">{{ h.pricePerNight | currency:'INR':'symbol':'1.0-0' }} / night</small>
              } @else {
                <b>{{ h.pricePerNight | currency:'INR':'symbol':'1.0-0' }}</b><small>per night</small>
                <small class="per">Pick dates to see availability</small>
              }
              <span class="go">{{ h.availableRooms === 0 ? 'See nearby dates' : 'View stay' }} →</span>
            </div>
          </a>
        }
      }
    </section>
  `,
  styles: [`
    .top { padding: 2.5rem 0 1.4rem; } h1 { font-size: clamp(1.8rem, 3.6vw, 2.6rem); margin: .4rem 0 1.2rem; }
    .refine { position: relative; z-index: 10; display: grid; grid-template-columns: 1fr 1.3fr auto; gap: 1rem; align-items: end; padding: 1rem 1.2rem; }
    .list { display: grid; gap: 1.1rem; }
    .hotel { display: grid; grid-template-columns: 220px 1fr 210px; text-decoration: none; overflow: hidden; transition: transform .2s, box-shadow .2s, border-color .2s; }
    .hotel:hover { transform: translateY(-3px); border-color: var(--ink); box-shadow: 8px 10px 0 -2px rgba(23,33,29,.12); }
    .cover { position: relative; min-height: 190px; display: flex; align-items: flex-end; padding: 1rem; color: rgba(255,255,255,.95); overflow: hidden; }
    .cover::before { content: ''; position: absolute; right: -30px; top: -30px; width: 130px; height: 130px; border-radius: 50%; background: rgba(255,255,255,.18); }
    .cover span { font-family: var(--serif); font-style: italic; font-size: 1.5rem; position: relative; }
    .body { padding: 1.2rem 1.4rem; display: grid; gap: .6rem; align-content: start; }
    .row { display: flex; gap: .7rem; align-items: center; flex-wrap: wrap; } h3 { font-size: 1.35rem; }
    .desc { margin: 0; color: var(--ink-2); font-size: .94rem; } .chips { display: flex; flex-wrap: wrap; gap: .4rem; }
    .tag { font-size: .72rem; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; padding: .2rem .6rem; border-radius: 999px; }
    .tag.ok { background: rgba(47,125,87,.14); color: var(--ok); } .tag.warn { background: rgba(183,121,31,.16); color: var(--warn); } .tag.bad { background: rgba(179,55,43,.14); color: var(--bad); }
    .price { padding: 1.2rem 1.3rem; border-left: 1.5px dashed var(--line); display: grid; align-content: center; gap: .15rem; text-align: right; }
    .price b { font-family: var(--serif); font-size: 1.7rem; } .price small { color: var(--ink-2); } .per { font-size: .8rem; }
    .go { margin-top: .6rem; font-weight: 700; color: var(--clay); }
    .full .cover { filter: grayscale(.7); } .empty { padding: 2rem; text-align: center; } .retry { margin-left: .8rem; padding: .4rem 1rem; }
    @media (max-width: 860px) { .refine { grid-template-columns: 1fr; } .hotel { grid-template-columns: 1fr; } .cover { min-height: 110px; } .price { border-left: 0; border-top: 1.5px dashed var(--line); text-align: left; } }
  `]
})
export class StaysComponent {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  readonly hotels = signal<Hotel[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly range = signal<DateRange>({ checkIn: null, checkOut: null });
  location = '';
  cover = coverGradient;
  private seq = 0;

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe(p => {
      this.location = p.get('location') ?? '';
      this.range.set({ checkIn: p.get('checkIn'), checkOut: p.get('checkOut') });
      this.load();
    });
  }

  headline(): string {
    return this.location ? `Stays in ${this.location}` : 'Every stay, one place';
  }

  apply() {
    const { checkIn, checkOut } = this.range();
    this.router.navigate([], { queryParams: { location: this.location.trim() || null, checkIn, checkOut } });
  }

  async load() {
    const mine = ++this.seq;
    this.loading.set(true);
    this.error.set('');
    const { checkIn, checkOut } = this.range();
    try {
      const result = await firstValueFrom(this.api.search(this.location.trim(), checkIn, checkOut));
      if (mine === this.seq) this.hotels.set(result);
    } catch (e) {
      if (mine === this.seq) { this.hotels.set([]); this.error.set(errorOf(e).message); }
    } finally {
      if (mine === this.seq) this.loading.set(false);
    }
  }
}
