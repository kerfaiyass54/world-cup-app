import { Component, OnInit, inject, ChangeDetectorRef, ElementRef, ViewChild } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TournamentService } from '../../../tournament.service';
import { TeamService } from '../../../team.service';

@Component({
  selector: 'app-tournament-details',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './tournament-details.html',
  styleUrl: './tournament-details.css',
})
export class TournamentDetails implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly tournamentService = inject(TournamentService);
  private readonly teamService = inject(TeamService);
  private readonly location = inject(Location);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly router = inject(Router);

  tournamentId = '';
  tournament: any = null;
  teams: any[] = [];
  teamsMap: Record<string, any> = {};
  loading = true;
  navigationError = '';

  @ViewChild('carouselContainer') carouselContainer!: ElementRef;

  flagMap: Record<string, string> = {
    Argentina: 'ar', France: 'fr', Spain: 'es', England: 'gb-eng', Brazil: 'br',
    Portugal: 'pt', Germany: 'de', Netherlands: 'nl', Belgium: 'be', Croatia: 'hr',
    Uruguay: 'uy', Colombia: 'co', Morocco: 'ma', Japan: 'jp', Switzerland: 'ch',
    Austria: 'at', Norway: 'no', Mexico: 'mx', USA: 'us', Türkiye: 'tr', Sweden: 'se',
    Senegal: 'sn', Iran: 'ir', Ecuador: 'ec', Paraguay: 'py', Egypt: 'eg', Canada: 'ca',
    'South Korea': 'kr', Algeria: 'dz', 'Ivory Coast': 'ci', Scotland: 'gb-sct',
    Tunisia: 'tn', Ghana: 'gh', Czechia: 'cz', 'Bosnia and Herzegovina': 'ba',
    Australia: 'au', 'Saudi Arabia': 'sa', Panama: 'pa', Jordan: 'jo', Iraq: 'iq',
    Uzbekistan: 'uz', 'South Africa': 'za', 'Cape Verde': 'cv', 'DR Congo': 'cd',
    Qatar: 'qa', Haiti: 'ht', Curacao: 'cw', 'New Zealand': 'nz',
  };

  get tournamentIdentifier(): string {
    const id = this.tournamentId || this.tournament?.id || this.tournament?._id || this.tournament?.tournamentId;
    return id == null ? '' : String(id);
  }

  ngOnInit(): void {
    this.tournamentId = this.route.snapshot.paramMap.get('id') ?? '';
    this.loadTeams();
  }

  private refreshView(): void {
    this.cdr.detectChanges();
  }

  private normalizeId(value: unknown): string {
    return value == null ? '' : String(value);
  }

  private resolveGroupId(group: any): string {
    const raw = typeof group === 'string' || typeof group === 'number'
      ? group
      : group?.id ?? group?._id ?? group?.groupId;
    return this.normalizeId(raw);
  }

  private navigateWithIds(segments: string[]): void {
    if (segments.some(segment => !segment || segment === 'undefined' || segment === 'null')) {
      this.navigationError = 'This tournament or group is missing a valid identifier. Reload the tournament and try again.';
      return;
    }
    this.navigationError = '';
    this.router.navigate(segments);
  }

  viewStatistics(): void {
    this.navigateWithIds(['/', this.tournamentIdentifier, 'statistics']);
  }

  viewChampion(): void {
    this.navigateWithIds(['/', this.tournamentIdentifier, 'champion']);
  }

  viewStandings(group: any): void {
    const groupId = this.resolveGroupId(group);
    this.navigateWithIds(['/exhibition', 'tournaments', this.tournamentIdentifier, 'groups', groupId, 'standings']);
  }

  viewBracket(): void {
    this.navigateWithIds(['/', 'tournaments', this.tournamentIdentifier, 'bracket']);
  }

  loadTeams(): void {
    this.teamService.getAll().subscribe({
      next: (response: any) => {
        this.teams = response || [];
        this.teams.forEach(team => {
          const id = this.normalizeId(team?.id ?? team?._id ?? team?.teamId);
          if (id) this.teamsMap[id] = team;
        });
        this.loadTournament();
        this.refreshView();
      },
      error: error => {
        console.error(error);
        this.loadTournament();
      },
    });
  }

  loadTournament(): void {
    const id = this.tournamentIdentifier || this.route.snapshot.paramMap.get('id') || '';
    if (!id) {
      this.loading = false;
      this.navigationError = 'Tournament identifier is missing.';
      return;
    }

    this.tournamentService.getTournament(id).subscribe({
      next: response => {
        this.tournament = response;
        this.tournamentId = this.normalizeId(response?.id ?? response?._id ?? response?.tournamentId ?? id);
        this.loading = false;
        this.refreshView();
      },
      error: error => {
        console.error(error);
        this.loading = false;
        this.refreshView();
      },
    });
  }

  goBack(): void { this.location.back(); }

  scrollLeft(): void {
    this.carouselContainer?.nativeElement?.scrollBy({ left: -500, behavior: 'smooth' });
  }

  scrollRight(): void {
    this.carouselContainer?.nativeElement?.scrollBy({ left: 500, behavior: 'smooth' });
  }

  getTeam(teamId: string): any {
    return this.teamsMap[this.normalizeId(teamId)];
  }

  getTeamName(teamId: string): string {
    return this.getTeam(teamId)?.name || 'Unknown';
  }

  getFlag(teamId: string): string {
    const team = this.getTeam(teamId);
    const code = team ? this.flagMap[team.name] : undefined;
    return code ? `https://flagcdn.com/w40/${code}.png` : 'https://flagcdn.com/w40/un.png';
  }

  getAverageAbility(group: any): number {
    const teamIds = Array.isArray(group?.teamIds) ? group.teamIds : [];
    if (!teamIds.length) return 0;
    const total = teamIds.reduce((sum: number, id: string) => sum + (Number(this.getTeam(id)?.ability) || 0), 0);
    return Math.round(total / teamIds.length);
  }

  getTotalTeams(): number {
    const groups = Array.isArray(this.tournament?.groups) ? this.tournament.groups : [];
    return groups.reduce((total: number, group: any) => total + (Array.isArray(group?.teamIds) ? group.teamIds.length : 0), 0);
  }

  openGroup(group: any): void {
    const groupId = this.resolveGroupId(group);
    this.navigateWithIds(['/exhibition', this.tournamentIdentifier, 'groups', groupId]);
  }
}
