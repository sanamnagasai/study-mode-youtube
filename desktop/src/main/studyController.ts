import axios from 'axios';

const BACKEND_URL =
  process.env.BACKEND_URL || 'http://127.0.0.1:8000';

export function getBackendClient() {
  return {
    async setStudyMode(enabled: boolean) {
      await axios.post(`${BACKEND_URL}/study/mode`, { enabled });
    },
    async getStatus() {
      const { data } = await axios.get(`${BACKEND_URL}/study/status`);
      return data as { enabled: boolean };
    },
    async unlock(code: string) {
      const { data } = await axios.post(`${BACKEND_URL}/study/unlock`, {
        code
      });
      return data as { unlocked: boolean };
    }
  };
}

