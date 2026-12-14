/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AdminConsole } from './components/AdminConsole';
import { AuthViews } from './components/AuthViews';
import { HomeView } from './components/HomeView';
import { MemberDashboard } from './components/MemberDashboard';
import { ProjectReportView } from './components/ProjectReportView';
import { api } from './lib/api';
import type { AdminUser, Court, MemberUser } from './types';

type RouteState =
  | { view: 'home' }
  | { view: 'report' }
  | { view: 'auth'; mode: 'member-login' | 'register' | 'admin-login' }
  | { view: 'member'; token: string; user: MemberUser }
  | { view: 'admin'; token: string; admin: AdminUser };

export default function App() {
  const [route, setRoute] = useState<RouteState>({ view: 'home' });
  const [courts, setCourts] = useState<Court[]>([]);
  const [loadingCourts, setLoadingCourts] = useState(true);

  const loadCourts = useCallback(async () => {
    setLoadingCourts(true);
    try {
      const res = await api.getCourts();
      setCourts(res.courts);
    } catch {
      // keep existing state on transient errors
    } finally {
      setLoadingCourts(false);
    }
  }, []);

  useEffect(() => {
    loadCourts();
  }, [loadCourts]);

  if (route.view === 'home') {
    return (
      <HomeView
        courts={courts}
        loadingCourts={loadingCourts}
        onNavigateAuth={(mode) => setRoute({ view: 'auth', mode })}
        onOpenReport={() => setRoute({ view: 'report' })}
      />
    );
  }

  if (route.view === 'report') {
    return <ProjectReportView onBackHome={() => setRoute({ view: 'home' })} />;
  }

  if (route.view === 'auth') {
    return (
      <AuthViews
        initialMode={route.mode}
        onBackHome={() => setRoute({ view: 'home' })}
        onMemberAuthenticated={(token, user) => {
          loadCourts();
          setRoute({ view: 'member', token, user });
        }}
        onAdminAuthenticated={(token, admin) => {
          loadCourts();
          setRoute({ view: 'admin', token, admin });
        }}
      />
    );
  }

  if (route.view === 'member') {
    return (
      <MemberDashboard
        token={route.token}
        user={route.user}
        courts={courts}
        onRefreshCourts={loadCourts}
        onLogout={() => setRoute({ view: 'home' })}
      />
    );
  }

  return (
    <AdminConsole
      token={route.token}
      admin={route.admin}
      courts={courts}
      onRefreshCourts={loadCourts}
      onLogout={() => setRoute({ view: 'home' })}
    />
  );
}
