import { useState, useEffect } from 'react';
import echo from '@/api/echo';

export const useSystemStatus = (user) => {
  const [isMaintenance, setIsMaintenance] = useState(false);
  const [examInactive, setExamInactive] = useState(false);

  useEffect(() => {
    if (!user) return;

    const isAdmin = user?.role === 'admin' || user?.role === 'super_admin' || user?.role === 'superadmin';

    const channel = echo.channel('system-events')
      .listen('.maintenance.toggled', (event) => {
        const data = event.isMaintenance;
        
        const isMaint = !!data.is_maintenance;
        const isExamOff = !data.is_exam_active;

        if (!isAdmin) {
          setIsMaintenance(isMaint);
          setExamInactive(isExamOff);
        } else {
          setIsMaintenance(false);
          setExamInactive(false);
          window.dispatchEvent(new CustomEvent('admin-system-status', { 
            detail: { isMaintenance: isMaint, examInactive: isExamOff } 
          }));
        }
      });

    return () => {
      channel.stopListening('.maintenance.toggled');
      echo.leaveChannel('system-events');
    };
  }, [user]);

  return { isMaintenance, examInactive };
};
