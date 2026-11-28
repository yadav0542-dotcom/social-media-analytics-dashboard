
import { useCallback, useEffect, useState } from 'react';
import { Instagram, Video, ExternalLink } from 'lucide-react';
import { PageWrapper } from '../components/layout/PageWrapper';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

type SocialAccount = {
  id: string;
  platform: string;
  username: string;
};

export function Settings() {
  const { user } = useAuth();

  const [notice, setNotice] = useState('');
  const [accountsError, setAccountsError] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);

  const loadAccounts = useCallback(async () => {
    setLoadingAccounts(true);
    setAccountsError('');

    try {
      const response = await api.get<{ accounts: SocialAccount[] }>(
        '/accounts',
      );

      setAccounts(response.data.accounts ?? []);
    } catch (error) {
      console.error('Failed to load connected accounts:', error);
      setAccountsError('Could not load connected accounts. Please try again.');
    } finally {
      setLoadingAccounts(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('instagram');

    if (status === 'connected') {
      setNotice('Instagram connected successfully.');
    } else if (status === 'error') {
      setNotice(
        'Instagram connection failed. Check the backend terminal for details.',
      );
    }

    if (status) {
      window.history.replaceState({}, '', window.location.pathname);
    }

    void loadAccounts();
  }, [loadAccounts]);

  const instagramAccount = accounts.find(
    (account) => account.platform.toUpperCase() === 'INSTAGRAM',
  );

  const youtubeAccount = accounts.find(
    (account) => account.platform.toUpperCase() === 'YOUTUBE',
  );

  async function connectInstagram() {
    setConnecting(true);
    setNotice('');

    try {
      const response = await api.post<{ url: string }>(
        '/accounts/instagram/connect',
      );

      if (!response.data.url) {
        throw new Error('Instagram authorization URL was not returned.');
      }

      window.location.assign(response.data.url);
    } catch (error) {
      console.error('Instagram connection error:', error);
      setNotice(
        'Could not start Instagram login. Check your backend and Meta credentials.',
      );
      setConnecting(false);
    }
  }

  return (
    <PageWrapper title="Settings" eyebrow="Workspace">
      <div className="mb-5">
        <h2 className="font-display text-[24px] font-extrabold text-ink sm:text-[27px]">
          Workspace settings.
        </h2>
        <p className="mt-1.5 text-sm text-muted">
          Manage your profile and connected social channels.
        </p>
      </div>

      {notice && <p role={notice.toLowerCase().includes('failed') || notice.toLowerCase().startsWith('could not') ? 'alert' : 'status'} className={`mb-4 rounded-xl border px-4 py-3 text-sm ${notice.toLowerCase().includes('failed') || notice.toLowerCase().startsWith('could not') ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>{notice}</p>}
      {accountsError && <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><span>{accountsError}</span><button type="button" onClick={() => void loadAccounts()} className="font-bold underline">Retry</button></div>}
      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_3px_12px_rgba(27,39,33,.035)]">
          <h3 className="font-display text-sm font-extrabold text-ink">
            Your profile
          </h3>

          <div className="mt-5 space-y-4">
            <label className="block text-xs font-bold text-slate-600">
              Name
              <input
                value={user?.name ?? ''}
                readOnly
                className="mt-1.5 h-10 w-full rounded-xl border border-line bg-paper px-3 text-sm font-medium text-ink"
              />
            </label>

            <label className="block text-xs font-bold text-slate-600">
              Email
              <input
                value={user?.email ?? ''}
                readOnly
                className="mt-1.5 h-10 w-full rounded-xl border border-line bg-paper px-3 text-sm font-medium text-ink"
              />
            </label>

            <label className="block text-xs font-bold text-slate-600">
              Workspace role
              <div className="mt-2">
                <Badge tone="blue">{user?.role ?? 'VIEWER'}</Badge>
              </div>
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_3px_12px_rgba(27,39,33,.035)]">
          <h3 className="font-display text-sm font-extrabold text-ink">
            Social channels
          </h3>

          <p className="mt-1 text-xs text-muted">
            Connect your professional social accounts.
          </p>

          <div className="mt-5 space-y-3">
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-paper/60 p-4">
              <Instagram size={20} className="text-rose-600" />

              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-ink">
                  Instagram
                </div>
                <div className="mt-0.5 text-xs text-muted">
                  {instagramAccount
                    ? `@${instagramAccount.username}`
                    : 'Connect a professional account'}
                </div>
              </div>

              <Badge tone={loadingAccounts ? 'blue' : accountsError ? 'orange' : instagramAccount ? 'green' : 'neutral'}>
                {loadingAccounts ? 'Checking…' : accountsError ? 'Unavailable' : instagramAccount ? 'Connected' : 'Not connected'}
              </Badge>

              <Button
                onClick={connectInstagram}
                disabled={
                  connecting || loadingAccounts || Boolean(instagramAccount) || Boolean(accountsError)
                }
              >
                <ExternalLink size={15} />
                {connecting
                  ? 'Connecting...'
                  : instagramAccount
                    ? 'Connected'
                    : 'Connect Instagram'}
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-paper/60 p-4">
              <Video size={20} className="text-red-600" />

              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-ink">
                  YouTube
                </div>
                <div className="mt-0.5 text-xs text-muted">
                  {youtubeAccount
                    ? `@${youtubeAccount.username}`
                    : 'Connect a channel'}
                </div>
              </div>

              <Badge tone={loadingAccounts ? 'blue' : accountsError ? 'orange' : youtubeAccount ? 'green' : 'neutral'}>
                {loadingAccounts ? 'Checking…' : accountsError ? 'Unavailable' : youtubeAccount ? 'Connected' : 'Not connected'}
              </Badge>
            </div>
          </div>

        </section>
      </div>
    </PageWrapper>
  );
}
