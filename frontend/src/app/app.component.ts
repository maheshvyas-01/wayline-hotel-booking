import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="top no-print">
      <div class="container bar">
        <a routerLink="/" class="brand" aria-label="Wayline home">
          <span class="mark" aria-hidden="true"></span><span class="word">Wayline</span>
        </a>
        <nav>
          <a routerLink="/stays" routerLinkActive="on">Stays</a>
          <a routerLink="/manage" routerLinkActive="on">Manage booking</a>
        </nav>
      </div>
    </header>
    <main><router-outlet /></main>
    <footer class="foot no-print">
      <div class="container">
        <span class="word">Wayline</span>
        <span class="muted">A demo hotel booking portal. Prices in INR, check-in from 2:00 PM.</span>
      </div>
    </footer>
  `,
  styles: [`
    .top { position: sticky; top: 0; z-index: 20; background: rgba(244,238,227,.88); backdrop-filter: blur(10px); border-bottom: 1px solid var(--line); }
    .bar { display: flex; align-items: center; justify-content: space-between; height: 66px; }
    .brand { display: flex; align-items: center; gap: .6rem; text-decoration: none; }
    .mark { width: 22px; height: 22px; border-radius: 50%; background: conic-gradient(from 200deg, var(--clay), var(--sun), var(--forest), var(--clay)); box-shadow: inset 0 0 0 5px var(--paper); outline: 2px solid var(--forest); outline-offset: -2px; }
    .word { font-family: var(--serif); font-weight: 700; font-size: 1.45rem; letter-spacing: -.02em; }
    nav { display: flex; gap: .4rem; }
    nav a { text-decoration: none; font-weight: 600; font-size: .95rem; padding: .5rem .9rem; border-radius: 999px; color: var(--ink-2); }
    nav a:hover { background: var(--paper-2); color: var(--ink); }
    nav a.on { background: var(--forest); color: var(--paper); }
    main { min-height: calc(100vh - 66px - 96px); }
    .foot { margin-top: 4rem; border-top: 1px solid var(--line); padding: 2rem 0; }
    .foot .container { display: flex; flex-wrap: wrap; gap: .5rem 1.5rem; align-items: baseline; justify-content: space-between; }
    .foot .word { font-size: 1.1rem; }
  `]
})
export class AppComponent {}
