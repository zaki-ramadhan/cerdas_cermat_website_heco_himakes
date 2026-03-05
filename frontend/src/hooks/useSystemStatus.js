import { useState, useEffect } from 'react';
import echo from '@/api/echo';

/**
 * Custom Hook to handle system-wide status (Maintenance and Exam Access).
 * Centralizes logic to prevent code duplication in App.jsx.
 */
export const useSystemStatus = (user) => {
  const [isMaintenance, setIsMaintenance] = useState(false);
  const [examInactive, setExamInactive] = useState(false);

  useEffect(() => {
    if (!user) return;

    const isAdmin = user?.role === 'admin' || user?.role === 'super_admin' || user?.role === 'superadmin';

    const channel = echo.channel('system-events')
      .listen('.maintenance.toggled', (event) => {
        const data = event.isMaintenance;

        if (!isAdmin) {
          setIsMaintenance(!!data.is_maintenance);
          setExamInactive(!data.is_exam_active);
        } else {
          setIsMaintenance(false);
          setExamInactive(false);
        }
      });

    return () => {
      channel.stopListening('.maintenance.toggled');
      echo.leaveChannel('system-events');
    };
  }, [user]);

  return { isMaintenance, examInactive };
};
