import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, filter, forkJoin, map, of, switchMap, take, timer } from 'rxjs';
import { WcInfos } from './wc-infos/wc-infos';
import { TournamentsInfos } from './tournaments-infos/tournaments-infos';
import { TeamsInfos } from './teams-infos/teams-infos';
import { GeneralInfo } from './general-info/general-info';
import { ApiService } from '../../app.services';

@Component({
  selector: 'dashboard',
  standalone: true,
  templateUrl: './dashboard.html',
  imports: [WcInfos, TournamentsInfos, TeamsInfos, GeneralInfo],
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  activeTab = signal('wc');
  loading = signal(true);
  ready = signal(false);
  loadingMessage = signal('Waiting for World Cup analytics services…');

  ngOnInit(): void {
    this.waitForAnalytics();
  }

  select(tab: string): void {
    this.activeTab.set(tab);
  }

  private waitForAnalytics(): void {
    // The database and analytics topics may be empty during a cold start.
    // Keep the dashboard in its loading state until the Spring API exposes
    // both the general summary and team-statistics data.
    timer(0, 4000).pipe(
      switchMap(() => forkJoin({
        summary: this.api.summary().pipe(catchError(() => of(null))),
        teams: this.api.statsGetAll().pipe(catchError(() => of([] as any[]))),
      })),
      map(({ summary, teams }) => ({
        summary,
        teams,
        available: !!summary && Object.keys(summary).length > 0 &&
          Array.isArray(teams) && teams.length > 0,
      })),
      filter(result => result.available),
      take(1),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(() => {
      this.ready.set(true);
      this.loading.set(false);
    });
  }
}
