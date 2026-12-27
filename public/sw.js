self.addEventListener('push', (event) => {
  const payload = event.data ? event.data.json() : {};

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      const visibleAdminPage = windows.some((client) => {
        try {
          const url = new URL(client.url);
          return (
            url.origin === self.location.origin &&
            url.pathname.startsWith('/admin/') &&
            !url.pathname.startsWith('/admin/login') &&
            client.visibilityState === 'visible'
          );
        } catch {
          return false;
        }
      });

      if (visibleAdminPage) return;

      const title =
        typeof payload.title === 'string' && payload.title.trim()
          ? payload.title
          : 'Arthaprakriya admin notification';
      const body =
        typeof payload.body === 'string' && payload.body.trim()
          ? payload.body
          : 'Open the admin portal to review a new update.';

      await self.registration.showNotification(title, {
        body,
        icon: '/assets/aistudio/logo.webp',
        badge: '/assets/aistudio/logo.webp',
        tag: typeof payload.tag === 'string' ? payload.tag : 'arthaprakriya-admin',
        data: { url: '/admin/overview' },
      });
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  event.waitUntil(
    (async () => {
      const targetUrl = new URL('/admin/overview', self.location.origin);
      const windows = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      for (const client of windows) {
        if (new URL(client.url).origin !== self.location.origin) continue;
        await client.navigate(targetUrl.href);
        return client.focus();
      }

      return self.clients.openWindow(targetUrl.href);
    })(),
  );
});
