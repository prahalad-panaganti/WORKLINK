import { Component, ElementRef, HostListener, OnDestroy, inject, signal } from '@angular/core';

/**
 * "Developer" bar + full-screen story about why / how WorkLink was built.
 * Self-contained: its own template and styles, uses the app's existing CSS variables and .btn-primary look.
 * The photo (/developer.jpg) is only added to the page after the bar is clicked.
 */
@Component({
  selector: 'app-developer-story',
  standalone: true,
  template: `
    <div class="dv-wrap">
      <button type="button" class="btn-primary dv-bar" (click)="show()">Developer</button>
    </div>

    @if (isOpen()) {
      <div class="dv" role="dialog" aria-modal="true" aria-label="About the developer"
           (mousemove)="tilt($event)" (touchstart)="ts($event)" (touchend)="te($event)">

        <div class="dv-top">
          <div class="dv-bars">
            @for (s of slides; track s.label; let i = $index) {
              <b class="dv-b" [class.done]="i < cur()" [class.act]="i === cur()" [class.paused]="paused()"
                 (animationend)="i === cur() && go(cur() + 1)"><span></span></b>
            }
          </div>
          <div class="dv-who">
            <img class="dv-av" src="/developer.jpg" alt="" />
            <div class="dv-name"><b>Prahalad Panaganti</b><em>Developer of WorkLink</em></div>
            <button type="button" class="dv-x" aria-label="Close" (click)="hide()">&times;</button>
          </div>
        </div>

        <div class="dv-stage">

          <section class="dv-sl dv-hero" [attr.data-s]="st(0)">
            <div class="dv-in dv-hero-in">
              <img class="dv-photo" src="/developer.jpg" alt="Prahalad Panaganti, developer of WorkLink" />
              <div>
                <div class="dv-k">The developer</div>
                <h2>Hi, I’m Prahalad Panaganti</h2>
                <div class="dv-type">{{ typed() }}</div>
                <p>I designed and built WorkLink end to end: the Angular app you’re using, the Java Spring Boot server behind it, the database and the deployment. Here’s why I made it, how it works and what it stands for.</p>
              </div>
            </div>
          </section>

          <section class="dv-sl" [attr.data-s]="st(1)">
            <div class="dv-in">
              <div class="dv-k">Why I built it</div>
              <h2>Finding good help shouldn’t be a gamble</h2>
              <p>Every home needs a plumber, an electrician or a tutor at some point, yet finding someone reliable still means asking around, making calls and hoping for the best. WorkLink replaces that guesswork with trust, speed and transparency.</p>
              <div class="dv-grid">
                <div class="dv-card"><i>🤷</i><b>No trust</b><span>Strangers at your door with no verification.</span></div>
                <div class="dv-card"><i>🐌</i><b>Slow replies</b><span>Hours or days waiting for a callback.</span></div>
                <div class="dv-card"><i>💸</i><b>Unclear pricing</b><span>No easy way to compare before you commit.</span></div>
                <div class="dv-card"><i>🔍</i><b>Hidden talent</b><span>Skilled local workers nobody can find.</span></div>
              </div>
            </div>
          </section>

          <section class="dv-sl" [attr.data-s]="st(2)">
            <div class="dv-in">
              <div class="dv-k">What it serves</div>
              <h2>Two sides of one community</h2>
              <p>Customers get dependable local help in a few taps. Professionals get a profile, real visibility and steady work.</p>
              <div class="dv-grid">
                <div class="dv-card"><i>🔎</i><b>Browse real profiles</b><span>Catalog of plumbers, cleaners, tutors, electricians and more.</span></div>
                <div class="dv-card"><i>⏱️</i><b>Answer in 5 minutes</b><span>Providers must accept or reject fast; slow requests auto-reject so you’re never left waiting.</span></div>
                <div class="dv-card"><i>🧾</i><b>Clear bookings</b><span>Every booking gets a code like WL-000123, with cancel rules until the provider’s arrival time.</span></div>
                <div class="dv-card"><i>⭐</i><b>Reviews both ways</b><span>Customers review providers and providers review customers.</span></div>
                <div class="dv-card"><i>🔔</i><b>Live notifications</b><span>Instant alerts for requests, replies and updates.</span></div>
                <div class="dv-card"><i>📊</i><b>Analytics &amp; support</b><span>Insights dashboard and a complaints system reviewed by an admin.</span></div>
              </div>
            </div>
          </section>

          <section class="dv-sl" [attr.data-s]="st(3)">
            <div class="dv-in">
              <div class="dv-k">Trust &amp; safety</div>
              <h2>Trust is built in, not bolted on</h2>
              <div class="dv-tl">
                <div><small>VERIFY</small><b>Providers prove their skills</b><span>A skill quiz with a pass mark and daily attempt limits, plus uploaded evidence reviewed by an admin.</span></div>
                <div><small>BADGE</small><b>Verified badge</b><span>Approved professionals earn a visible badge on their profile.</span></div>
                <div><small>SIGN IN</small><b>Secure login</b><span>Password plus a 6-digit email code, or Google Sign-In. Sessions use signed JWT tokens.</span></div>
                <div><small>ADMIN</small><b>Human review</b><span>An admin panel to approve verifications and resolve complaints.</span></div>
              </div>
            </div>
          </section>

          <section class="dv-sl" [attr.data-s]="st(4)">
            <div class="dv-in">
              <div class="dv-k">How I built it &middot; Tech stack</div>
              <h2>A full-stack Java + Angular product</h2>
              <div class="dv-grid dv-stack">
                <div class="dv-card"><b>🎨 Frontend</b>
                  <div class="dv-chips"><span>Angular 19</span><span>TypeScript</span><span>RxJS</span><span>Standalone components</span><span>Router guards</span><span>HTTP interceptor</span></div></div>
                <div class="dv-card"><b>⚙️ Backend</b>
                  <div class="dv-chips"><span>Java 21</span><span>Spring Boot 3</span><span>REST API</span><span>Spring Security</span><span>Scheduled jobs</span><span>Maven</span></div></div>
                <div class="dv-card"><b>🗄️ Data</b>
                  <div class="dv-chips"><span>Spring Data JPA</span><span>Hibernate</span><span>MySQL</span><span>H2</span></div></div>
                <div class="dv-card"><b>🔐 Auth &amp; services</b>
                  <div class="dv-chips"><span>JWT</span><span>Google Sign-In</span><span>Email login codes</span><span>Brevo email API</span></div></div>
                <div class="dv-card"><b>📱 PWA</b>
                  <div class="dv-chips"><span>Service Worker</span><span>Web App Manifest</span><span>Installable</span><span>Instant open</span></div></div>
                <div class="dv-card"><b>🚢 Deployment</b>
                  <div class="dv-chips"><span>Docker multi-stage</span><span>Render</span><span>Git &amp; GitHub</span><span>Keep-alive</span></div></div>
              </div>
              <p class="dv-note">One Docker build compiles the Angular app and packages it inside the Spring Boot server, so a single service delivers the whole product.</p>
            </div>
          </section>

          <section class="dv-sl" [attr.data-s]="st(5)">
            <div class="dv-in">
              <div class="dv-k">My vision</div>
              <h2>Trusted work, in every neighbourhood</h2>
              <p>I want WorkLink to be the first place anyone turns to for local help, and the best place for skilled professionals to grow their work.</p>
              <div class="dv-grid">
                <div class="dv-card"><i>📍</i><b>More cities</b><span>Expanding neighbourhood by neighbourhood.</span></div>
                <div class="dv-card"><i>🧰</i><b>More categories</b><span>Home repairs, beauty, fitness, learning and beyond.</span></div>
                <div class="dv-card"><i>💳</i><b>Secure payments</b><span>Pay safely inside the app.</span></div>
                <div class="dv-card"><i>💬</i><b>In-app chat</b><span>Talk to professionals before you book.</span></div>
                <div class="dv-card"><i>🔔</i><b>Push notifications</b><span>Instant alerts even when the app is closed.</span></div>
                <div class="dv-card"><i>📱</i><b>Native mobile app</b><span>Built on today’s installable PWA foundation.</span></div>
              </div>
              <button type="button" class="btn-primary btn-lg dv-cta" (click)="hide()">Back to WorkLink</button>
            </div>
          </section>
        </div>

        <div class="dv-tap dv-l" (click)="go(cur() - 1)" (pointerdown)="paused.set(true)" (pointerup)="paused.set(false)" (pointerleave)="paused.set(false)" (pointercancel)="paused.set(false)"></div>
        <div class="dv-tap dv-r" (click)="go(cur() + 1)" (pointerdown)="paused.set(true)" (pointerup)="paused.set(false)" (pointerleave)="paused.set(false)" (pointercancel)="paused.set(false)"></div>

        <nav class="dv-hl" aria-label="Story sections">
          @for (s of slides; track s.label; let i = $index) {
            <button type="button" [class.on]="i === cur()" (click)="go(i)"><i>{{ s.icon }}</i>{{ s.label }}</button>
          }
        </nav>
      </div>
    }
  `,
  styles: [`
    :host { display: block; }

    /* ---------- the bar: same page gutters as the header / rest of the page ---------- */
    .dv-wrap {
      max-width: 1180px;
      margin: clamp(72px, 14vh, 140px) auto 0;
      padding: 0 28px calc(40px + var(--safe-bottom, 0px));
    }
    .dv-bar {
      position: relative; overflow: hidden;
      display: flex; width: 100%; min-height: 58px;
      padding: 16px 20px; border-radius: 12px;
      font-size: clamp(1rem, 0.9rem + 0.6vw, 1.2rem);
      letter-spacing: 0.16em; text-transform: uppercase;
    }
    .dv-bar::after {
      content: ''; position: absolute; inset: 0; pointer-events: none;
      background: linear-gradient(110deg, transparent 35%, rgba(255,255,255,0.7) 50%, transparent 65%);
      background-size: 250% 100%; animation: dv-shine 3.8s infinite;
    }
    @keyframes dv-shine { from { background-position: 150% 0; } to { background-position: -100% 0; } }
    @media (min-width: 1100px) { .dv-wrap { padding-left: 40px; padding-right: 40px; } }
    @media (max-width: 720px)  { .dv-wrap { padding-left: 14px; padding-right: 14px; margin-top: 64px; } .dv-bar { min-height: 54px; letter-spacing: 0.12em; } }

    /* ---------- full-screen story ---------- */
    .dv {
      position: fixed; inset: 0; z-index: 1000; overflow: hidden;
      background: radial-gradient(circle at 50% 20%, #17345f 0%, #070b14 60%, #04060c 100%);
      color: var(--ink, #e9edf1); perspective: 1600px;
      animation: dv-in .6s cubic-bezier(.2,1,.3,1);
    }
    @keyframes dv-in { from { opacity: 0; transform: scale(.88) rotateX(10deg); } }
    .dv-top {
      position: absolute; z-index: 5; top: 0; left: 0; right: 0;
      padding: calc(12px + var(--safe-top, 0px)) clamp(12px, 4vw, 40px) 0;
      background: linear-gradient(rgba(0,0,0,.75), transparent);
    }
    .dv-bars { display: flex; gap: 5px; }
    .dv-b { flex: 1; height: 3px; border-radius: 3px; background: rgba(255,255,255,.25); overflow: hidden; }
    .dv-b span { display: block; height: 100%; width: 0; background: #fff; }
    .dv-b.done span { width: 100%; }
    .dv-b.act span { animation: dv-fill 9s linear forwards; }
    .dv-b.act.paused span { animation-play-state: paused; }
    @keyframes dv-fill { to { width: 100%; } }
    .dv-who { display: flex; align-items: center; gap: 10px; margin: 12px 0 8px; font-size: .9rem; }
    .dv-av { width: 36px; height: 36px; border-radius: 50%; object-fit: cover; object-position: 56% 25%; box-shadow: 0 0 0 2px #5cc8ff; }
    .dv-name { display: flex; flex-direction: column; line-height: 1.25; min-width: 0; }
    .dv-name em { font-style: normal; font-size: .75rem; opacity: .65; }
    .dv-x { margin-left: auto; width: 40px; height: 40px; border-radius: 50%; border: 0; cursor: pointer; font-size: 1.6rem; line-height: 1; color: #fff; background: rgba(0,0,0,.45); }

    .dv-stage { position: absolute; inset: 0; perspective: 1400px; }
    .dv-sl {
      position: absolute; inset: 0; display: flex; align-items: center; overflow-y: auto;
      padding: calc(92px + var(--safe-top, 0px)) clamp(18px, 6vw, 80px) calc(118px + var(--safe-bottom, 0px));
      opacity: 0; pointer-events: none;
      transition: transform .8s cubic-bezier(.3,.9,.3,1), opacity .5s;
    }
    .dv-sl[data-s='on'] { opacity: 1; transform: none; pointer-events: auto; }
    .dv-sl[data-s='p'] { transform: translateX(-45%) rotateY(60deg); }
    .dv-sl[data-s='n'] { transform: translateX(45%) rotateY(-60deg); }
    .dv-in { width: 100%; max-width: 1000px; margin: auto; }
    .dv-k { color: #5cc8ff; letter-spacing: .16em; font-size: .8rem; text-transform: uppercase; }
    .dv h2 { margin: 6px 0 14px; font-size: clamp(1.7rem, 4.6vw, 3.1rem); line-height: 1.1; color: #fff; }
    .dv p { color: #b9c5d6; line-height: 1.7; font-size: clamp(.95rem, 1.7vw, 1.2rem); max-width: 680px; margin: 0 0 8px; }
    .dv-note { margin-top: 16px !important; }

    .dv-hero-in { display: grid; grid-template-columns: 1fr; gap: 22px; align-items: center; }
    @media (min-width: 800px) { .dv-hero-in { grid-template-columns: 1fr 1fr; gap: 48px; } }
    .dv-photo {
      display: block; width: 100%; max-width: 460px; aspect-ratio: 1 / 1.1; margin: 0 auto; object-fit: cover; object-position: 56% 25%;
      border-radius: 22px; transition: transform .15s;
      box-shadow: 0 30px 70px rgba(0,0,0,.7), 0 0 0 1px rgba(92,200,255,.35), 0 0 60px rgba(92,200,255,.2);
    }
    @media (max-width: 799px) { .dv-photo { max-width: min(300px, 70vw); aspect-ratio: 1 / 1; } }
    .dv-type { font-family: 'IBM Plex Mono', ui-monospace, monospace; color: #5cc8ff; min-height: 24px; margin-bottom: 10px; }

    .dv-grid { display: grid; gap: 12px; margin-top: 18px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr)); }
    .dv-stack { grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); }
    .dv-card { padding: 16px; border-radius: 16px; background: linear-gradient(135deg, rgba(255,255,255,.09), rgba(255,255,255,.03)); border: 1px solid rgba(255,255,255,.13); transition: transform .3s, box-shadow .3s; }
    .dv-card:hover { transform: perspective(700px) rotateX(5deg) translateY(-5px); box-shadow: 0 18px 30px rgba(0,0,0,.6), 0 0 0 1px rgba(92,200,255,.4); }
    .dv-card i { font-style: normal; font-size: 1.6rem; }
    .dv-card b { display: block; margin: 4px 0; font-size: 1.05rem; color: #fff; }
    .dv-card span { color: #8a97ab; font-size: .88rem; line-height: 1.5; display: block; }
    .dv-chips { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 10px; }
    .dv-chips span { padding: 5px 11px; border-radius: 99px; background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.16); font-size: .8rem; color: #d3dcea; }

    .dv-tl { border-left: 2px solid rgba(255,255,255,.18); margin: 20px 0 0 6px; padding-left: 22px; }
    .dv-tl > div { position: relative; margin-bottom: 18px; }
    .dv-tl > div::before { content: ''; position: absolute; left: -29px; top: 5px; width: 12px; height: 12px; border-radius: 50%; background: #5cc8ff; box-shadow: 0 0 12px #5cc8ff; }
    .dv-tl small { display: block; color: #5cc8ff; font-size: .72rem; letter-spacing: .12em; }
    .dv-tl b { display: block; margin: 2px 0; font-size: 1.1rem; color: #fff; }
    .dv-tl span { color: #8a97ab; font-size: .9rem; }
    .dv-cta { margin-top: 22px; }

    .dv-tap { position: absolute; z-index: 4; top: 96px; bottom: 110px; width: 12%; }
    .dv-l { left: 0; } .dv-r { right: 0; }

    .dv-hl {
      position: absolute; z-index: 5; left: 0; right: 0; bottom: 0; display: flex; justify-content: center;
      gap: clamp(6px, 2.2vw, 24px); padding: 12px 8px calc(14px + var(--safe-bottom, 0px));
      background: linear-gradient(transparent, rgba(0,0,0,.9)); overflow-x: auto;
    }
    .dv-hl button { display: flex; flex-direction: column; align-items: center; gap: 5px; background: none; border: 0; cursor: pointer; color: #9fb0c6; font: inherit; font-size: .68rem; flex: 0 0 auto; }
    .dv-hl button i { width: clamp(40px, 11vw, 50px); height: clamp(40px, 11vw, 50px); border-radius: 50%; display: grid; place-items: center; font-style: normal; font-size: clamp(1.1rem, 4vw, 1.4rem); background: #10182a; box-shadow: 0 0 0 2px #2a3550; transition: .3s; }
    .dv-hl button.on { color: #fff; }
    .dv-hl button.on i { box-shadow: 0 0 0 2px #5cc8ff, 0 0 0 4px #a78bfa; transform: translateY(-4px) scale(1.1); }
    @media (max-width: 720px) { .dv-tap { width: 9%; } }
  `],
})
export class DeveloperStoryComponent implements OnDestroy {
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  slides = [
    { icon: '👋', label: 'Hello' },
    { icon: '❓', label: 'Why' },
    { icon: '🤝', label: 'Serves' },
    { icon: '🛡️', label: 'Trust' },
    { icon: '🛠️', label: 'Stack' },
    { icon: '🚀', label: 'Vision' },
  ];

  isOpen = signal(false);
  cur = signal(0);
  paused = signal(false);
  typed = signal('');
  private typeTimer: ReturnType<typeof setInterval> | null = null;
  private x0 = 0;

  st(i: number): 'on' | 'p' | 'n' { return i === this.cur() ? 'on' : i < this.cur() ? 'p' : 'n'; }

  show() {
    this.cur.set(0);
    this.paused.set(false);
    this.isOpen.set(true);
    document.body.style.overflow = 'hidden';
    this.typeIt();
  }

  hide() {
    this.isOpen.set(false);
    this.stopType();
    document.body.style.overflow = '';
  }

  go(i: number) {
    if (i < 0) i = 0;
    if (i >= this.slides.length) { this.hide(); return; }
    this.cur.set(i);
    if (i === 0) this.typeIt();
  }

  private typeIt() {
    this.stopType();
    const w = 'Building things people can trust_';
    let n = 0;
    this.typed.set('');
    this.typeTimer = setInterval(() => {
      this.typed.set(w.slice(0, ++n));
      if (n >= w.length) this.stopType();
    }, 55);
  }
  private stopType() { if (this.typeTimer) { clearInterval(this.typeTimer); this.typeTimer = null; } }

  tilt(e: MouseEvent) {
    if (this.cur() !== 0) return;
    const p = this.host.nativeElement.querySelector('.dv-photo') as HTMLElement | null;
    if (!p) return;
    const x = e.clientX / window.innerWidth - 0.5;
    const y = e.clientY / window.innerHeight - 0.5;
    p.style.transform = 'perspective(900px) rotateY(' + x * 20 + 'deg) rotateX(' + -y * 20 + 'deg)';
  }

  ts(e: TouchEvent) { this.x0 = e.changedTouches[0].clientX; }
  te(e: TouchEvent) {
    const dx = e.changedTouches[0].clientX - this.x0;
    if (Math.abs(dx) > 60) this.go(this.cur() + (dx < 0 ? 1 : -1));
  }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent) {
    if (!this.isOpen()) return;
    if (e.key === 'Escape') this.hide();
    else if (e.key === 'ArrowRight') this.go(this.cur() + 1);
    else if (e.key === 'ArrowLeft') this.go(this.cur() - 1);
  }

  ngOnDestroy() { this.stopType(); document.body.style.overflow = ''; }
}
