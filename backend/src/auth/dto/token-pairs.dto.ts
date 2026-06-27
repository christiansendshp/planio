export class AuthTokensDto {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    displayName: string;
    isSuperadmin: boolean;
  };
}

export class RefreshDto {
  refreshToken: string;
}
