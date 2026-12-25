import { CAP31_SUBTITLES } from './cap31Subtitles';
import { CAP32_SUBTITLES } from './cap32Subtitles';
import { CAP31_STUDY, CAP32_STUDY } from './studyData';
import type { EpisodeConfig, EpisodeId } from './types';

export const EPISODES: Record<EpisodeId, EpisodeConfig> = {
  cap31: {
    id: 'cap31',
    number: 31,
    title: 'Capítulo 31',
    subtitle: 'El cuarto Rey Mago y el regreso a la mansión',
    youtubeId: 'RudZYRbeY18',
    youtubeUrl: 'https://www.youtube.com/watch?v=RudZYRbeY18',
    durationLabel: '40:31',
    subtitles: CAP31_SUBTITLES,
    study: CAP31_STUDY,
  },
  cap32: {
    id: 'cap32',
    number: 32,
    title: 'Capítulo 32',
    subtitle: 'La vuelta de Milagros y la invitación a la fiesta',
    youtubeId: 'Oy7e4CO4WSk',
    youtubeUrl: 'https://www.youtube.com/watch?v=Oy7e4CO4WSk',
    durationLabel: '40:26',
    subtitles: CAP32_SUBTITLES,
    study: CAP32_STUDY,
  },
};

export const EPISODE_LIST: EpisodeConfig[] = [EPISODES.cap31, EPISODES.cap32];
