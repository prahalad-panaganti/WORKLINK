import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { ToastService } from '../core/toast.service';
import { Row } from '../core/models';
import { compressImage, readAsDataUrl } from '../core/utils';
import { VerifyBadgeComponent } from '../shared/verify-badge.component';

interface Doc { name: string; dataUrl: string; isPdf: boolean; }

@Component({
  selector: 'app-verification',
  standalone: true,
  imports: [FormsModule, RouterLink, VerifyBadgeComponent],
  template: `
    <main class="app">
      <div class="breadcrumb"><a routerLink="/dashboard">Dashboard</a> / Skill verification</div>
      <h2>Skill verification</h2>
      <p class="muted">Show customers you can do the job. Professionals upload a certificate or ID; independent workers upload work photos and pass a short quiz.</p>

      @if (error()) { <div class="empty-state">{{ error() }}</div> }
      @else if (!v()) { <div class="empty-state">Loading…</div> }
      @else {
        <div class="verif-panel">
          <h3>Your level <app-verify-badge [badge]="v()!['badge']" /></h3>
          <p class="muted" style="margin:0">{{ statusText(v()!['status']) }}</p>
          @if (v()!['status'] === 'rejected' && v()!['review_note']) {
            <p style="color:var(--brick);margin:8px 0 0"><strong>Reason:</strong> {{ v()!['review_note'] }}</p>
          }
          @if (v()!['status'] === 'approved') {
            <p class="verif-note">Submitting new evidence sends your profile back to review, and it is hidden from customers until it is approved again.</p>
          }
        </div>

        <div class="path-cards">
          <button type="button" class="path-card" [class.active]="chosen() === 'professional'" (click)="chosen.set('professional')">
            <strong>🎓 I'm a professional</strong>
            <span>I have a certificate, company ID (e.g. Urban Company, Pronto), licence or permit.</span>
          </button>
          <button type="button" class="path-card" [class.active]="chosen() === 'independent'" (click)="chosen.set('independent')">
            <strong>🛠️ I'm an independent / local worker</strong>
            <span>No certificate needed. Upload photos of your past work and pass a short quiz.</span>
          </button>
        </div>

        @if (chosen() === 'professional') {
          <div class="card">
            <h3>Upload your credentials</h3>
            <div class="field"><label>Issued by *</label>
              <input maxlength="80" placeholder="e.g. Urban Company, ITI Bengaluru, Electrical licensing board" [(ngModel)]="issuer" /></div>
            <div class="field"><label>Certificate / ID / licence (1–3 files: JPG, PNG or PDF)</label>
              <input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" multiple (change)="onDocs($event)" /></div>
            <div class="thumb-row">
              @for (d of docs(); track $index) {
                <div class="thumb">
                  @if (d.isPdf) { <div class="thumb-doc">📄 {{ d.name }}</div> } @else { <img [src]="d.dataUrl" alt="document" /> }
                  <button type="button" (click)="removeDoc($index)">×</button>
                </div>
              }
            </div>
            <p class="verif-note">🔒 Your documents are private. Only WorkLink's reviewer can open them — customers just see "Credentials reviewed" and who issued it.</p>
            <button class="btn-primary" [disabled]="submitting()" (click)="submit()">{{ submitting() ? 'Submitting…' : 'Submit for review' }}</button>
          </div>
        }

        @if (chosen() === 'independent') {
          <div class="card">
            <h3>1. Tick the work you really do</h3>
            <div class="skill-checks">
              @for (s of v()!['skill_options']; track s) {
                <label><input type="checkbox" [checked]="skills().has(s)" (change)="toggleSkill(s, $event)" /> {{ s }}</label>
              }
            </div>
            <h3>2. Photos of your previous work (2–3)</h3>
            <input type="file" accept="image/png,image/jpeg,image/webp" multiple (change)="onPhotos($event)" />
            <div class="thumb-row">
              @for (d of photos(); track $index) {
                <div class="thumb"><img [src]="d" alt="work" /><button type="button" (click)="removePhoto($index)">×</button></div>
              }
            </div>
            <p class="verif-note">Photos are shrunk automatically. Use real photos of jobs you completed.</p>

            <h3>3. Skill quiz ({{ q().total }} questions, pass {{ q().pass_mark }})</h3>
            @if (!q().available) { <p class="muted">No quiz exists for this service yet.</p> }
            @else {
              @if (q().passed) { <div class="quiz-result pass">✔ Quiz passed{{ q().score != null ? ' (best score ' + q().score + '/' + q().total + ')' : '' }}.</div> }
              @if (quizResult() && !quizResult()!['passed']) {
                <div class="quiz-result fail">You scored {{ quizResult()!['score'] }}/{{ quizResult()!['total'] }}. You need {{ q().pass_mark }}. Attempts left today: {{ quizResult()!['attempts_left'] }}.</div>
              }
              @if (questions(); as qs) {
                @for (x of qs; track x['id']; let i = $index) {
                  <div class="quiz-q"><p>{{ i + 1 }}. {{ x['q'] }}</p>
                    @for (o of x['options']; track $index; let j = $index) {
                      <label><input type="radio" [name]="'q' + x['id']" [checked]="answers[x['id']] === j" (change)="answers[x['id']] = j" /> {{ o }}</label>
                    }
                  </div>
                }
                <button class="btn-primary" type="button" (click)="submitQuiz()">Submit answers</button>
              } @else if (q().attempts_left > 0) {
                <button class="btn-ghost" type="button" style="color:var(--ink);border-color:var(--line)" (click)="startQuiz()">
                  {{ q().passed ? 'Retake quiz' : 'Start quiz' }} ({{ q().attempts_left }} attempt{{ q().attempts_left === 1 ? '' : 's' }} left today)</button>
              } @else { <p class="muted">No attempts left today. Please come back in 24 hours.</p> }
            }

            <h3>4. A past customer who can confirm your work <span class="muted" style="font-weight:400">(optional)</span></h3>
            <div class="form-row">
              <div class="field"><label>Name</label><input maxlength="60" [(ngModel)]="refName" /></div>
              <div class="field"><label>Phone</label><input maxlength="15" [(ngModel)]="refPhone" /></div>
            </div>
            <button class="btn-primary" [disabled]="submitting()" (click)="submit()">{{ submitting() ? 'Submitting…' : 'Submit for review' }}</button>
            <p class="verif-note">The experience years on your profile are self-declared. A reviewer checks your photos before the badge is shown.</p>
          </div>
        }
        @if (formError()) { <div class="form-error">{{ formError() }}</div> }
      }
    </main>`,
})
export class VerificationComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private router = inject(Router);

  v = signal<Row | null>(null);
  error = signal('');
  formError = signal('');
  chosen = signal<'independent' | 'professional' | null>(null);
  photos = signal<string[]>([]);
  docs = signal<Doc[]>([]);
  skills = signal<Set<string>>(new Set());
  questions = signal<Row[] | null>(null);
  quizResult = signal<Row | null>(null);
  submitting = signal(false);
  answers: Record<number, number> = {};
  issuer = ''; refName = ''; refPhone = '';

  q = () => this.v()!['quiz'];
  statusText = (s: string) => ({
    unverified: 'Not verified yet — your profile is hidden from customers until an admin approves it.',
    submitted: 'Your evidence is waiting for review. Your profile is hidden from customers until it is approved.',
    approved: 'Approved — your profile is live and customers can book you.',
    rejected: 'Not approved. See the reason below and submit again.',
  } as Record<string, string>)[s] ?? '';

  ngOnInit() { this.load(true); }

  async load(first = false) {
    try {
      const { verification } = await this.api.get('/verification/me');
      if (!verification) { this.router.navigateByUrl('/provider-setup'); return; }
      this.v.set(verification);
      if (first) {
        this.chosen.set(verification.type || null);
        this.skills.set(new Set(verification.skills));
        this.issuer = verification.certificate_issuer || '';
        this.refName = verification.reference_name || '';
        this.refPhone = verification.reference_phone || '';
      }
    } catch (e: any) { this.error.set(e.message); }
  }

  toggleSkill(s: string, ev: Event) {
    const next = new Set(this.skills());
    (ev.target as HTMLInputElement).checked ? next.add(s) : next.delete(s);
    this.skills.set(next);
  }

  async onPhotos(ev: Event) {
    const input = ev.target as HTMLInputElement;
    for (const f of Array.from(input.files ?? [])) {
      if (this.photos().length >= 3) { this.toast.show('Maximum 3 photos.', true); break; }
      try { const d = await compressImage(f); this.photos.update((p) => [...p, d]); } catch (e: any) { this.toast.show(e.message, true); }
    }
    input.value = '';
  }
  removePhoto(i: number) { this.photos.update((p) => p.filter((_, k) => k !== i)); }

  async onDocs(ev: Event) {
    const input = ev.target as HTMLInputElement;
    for (const f of Array.from(input.files ?? [])) {
      if (this.docs().length >= 3) { this.toast.show('Maximum 3 files.', true); break; }
      try {
        const isPdf = f.type === 'application/pdf';
        if (isPdf && f.size > 1.4 * 1024 * 1024) { this.toast.show('PDF must be under 1.4 MB.', true); continue; }
        const dataUrl = isPdf ? await readAsDataUrl(f) : await compressImage(f, 1400, 0.8);
        this.docs.update((d) => [...d, { name: f.name, isPdf, dataUrl }]);
      } catch (e: any) { this.toast.show(e.message, true); }
    }
    input.value = '';
  }
  removeDoc(i: number) { this.docs.update((d) => d.filter((_, k) => k !== i)); }

  async startQuiz() {
    try { this.answers = {}; this.questions.set((await this.api.get('/verification/quiz')).questions); this.quizResult.set(null); }
    catch (e: any) { this.toast.show(e.message, true); }
  }

  async submitQuiz() {
    const qs = this.questions()!;
    const answers = qs.map((x) => (this.answers[x['id']] ?? -1));
    if (answers.includes(-1)) return this.toast.show('Please answer every question.', true);
    try {
      const r = await this.api.post('/verification/quiz', { answers });
      this.quizResult.set(r);
      this.questions.set(null);
      await this.load();
      this.toast.show(r.passed ? 'Quiz passed! 🎉' : 'Not passed this time.', !r.passed);
    } catch (e: any) { this.toast.show(e.message, true); }
  }

  async submit() {
    this.formError.set('');
    const body = this.chosen() === 'professional'
      ? { type: 'professional', certificate_issuer: this.issuer, documents: this.docs().map((d) => d.dataUrl) }
      : { type: 'independent', photos: this.photos(), skills: [...this.skills()], reference_name: this.refName, reference_phone: this.refPhone };
    this.submitting.set(true);
    try {
      await this.api.post('/verification/submit', body);
      this.toast.show('Submitted for review.');
      this.photos.set([]); this.docs.set([]); this.questions.set(null); this.quizResult.set(null);
      await this.load();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e: any) { this.formError.set(e.message); }
    this.submitting.set(false);
  }
}
