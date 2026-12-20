// Company page: why collaborate (pinned points), team (portrait and bio).
import { initCoTeam } from './company-team';
import { initCoWhy } from './company-why';

export function initCompany() {
  initCoWhy();
  initCoTeam();
}
