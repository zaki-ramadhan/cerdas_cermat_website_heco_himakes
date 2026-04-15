import { useState, useEffect, useRef } from 'react';
import echo from '@/api/echo';
import { toast } from 'react-toastify';

export const useSystemStatus = (user) => {
  const [isMaintenance, setIsMaintenance] = useState(false);
  const [examInactive, setExamInactive] = useState(false);
  const maintenanceTimerRef = useRef(null);

  useEffect(() => {
    if (!user) return;

    const isAdmin = user?.role === 'admin' || user?.role === 'super_admin' || user?.role === 'superadmin';

    const handleMaintenanceFromApi = () => {
      if (isAdmin) return;
      setIsMaintenance(true);
      setExamInactive(true);
    };

    window.addEventListener('maintenance-mode', handleMaintenanceFromApi);

    const channel = echo.channel('system-events')
      .listen('.maintenance.toggled', (event) => {
        const data = event.isMaintenance;
        
        const isMaint = !!data.is_maintenance;
        const isExamOff = !data.is_exam_active;
        const duration = data.maintenance_duration || '15-30 Menit';
        const countdown = Number.isFinite(Number(data.maintenance_countdown)) ? Number(data.maintenance_countdown) : 0;
        const startedAtRaw = data.maintenance_started_at || null;
        let remainingCountdown = countdown;

        if (startedAtRaw && countdown > 0) {
          const startedAt = new Date(startedAtRaw);
          if (!Number.isNaN(startedAt.getTime())) {
            const elapsed = Math.floor((Date.now() - startedAt.getTime()) / 1000);
            remainingCountdown = Math.max(0, countdown - Math.max(0, elapsed));
          }
        }

        try {
          if (duration) localStorage.setItem('maintenance_duration', String(duration));
          if (countdown !== null && countdown !== undefined) localStorage.setItem('maintenance_countdown', String(countdown));
          if (startedAtRaw) localStorage.setItem('maintenance_started_at', String(startedAtRaw));
        } catch (e) {}

        if (maintenanceTimerRef.current) {
          clearTimeout(maintenanceTimerRef.current);
          maintenanceTimerRef.current = null;
        }

        if (!isAdmin) {
          // If maintenance is enabled, optionally give a grace countdown before locking the UI.
          if (isMaint && remainingCountdown > 0) {
            toast.warning(`Maintenance akan dimulai dalam ${remainingCountdown} detik.`, { autoClose: 4000 });
            setIsMaintenance(false);
            maintenanceTimerRef.current = setTimeout(() => {
              setIsMaintenance(true);
              maintenanceTimerRef.current = null;
            }, remainingCountdown * 1000);
          } else {
            setIsMaintenance(isMaint);
          }
          setExamInactive(isExamOff);
        } else {
          setIsMaintenance(false);
          setExamInactive(false);
          window.dispatchEvent(new CustomEvent('admin-system-status', { 
            detail: { isMaintenance: isMaint, examInactive: isExamOff, duration } 
          }));
        }
      });

    return () => {
      if (maintenanceTimerRef.current) {
        clearTimeout(maintenanceTimerRef.current);
        maintenanceTimerRef.current = null;
      }
      channel.stopListening('.maintenance.toggled');
      echo.leaveChannel('system-events');
      window.removeEventListener('maintenance-mode', handleMaintenanceFromApi);
    };
  }, [user]);

  return { isMaintenance, examInactive };
};
