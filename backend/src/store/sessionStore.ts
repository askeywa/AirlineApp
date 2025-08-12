class SessionStore {
  private userIdToOffers: Map<string, any[]> = new Map();

  setOffers(userId: string, offers: any[]): void {
    this.userIdToOffers.set(userId, offers);
  }

  getOffers(userId: string): any[] | undefined {
    return this.userIdToOffers.get(userId);
  }
}

export const sessionStore = new SessionStore();
