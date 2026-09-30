
    document.getElementById('contact-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const details = new FormData(event.currentTarget);
      const subject = `[Website] ${details.get('subject')}`;
      const body = [
        `Name: ${details.get('firstName')} ${details.get('lastName')}`,
        `Email: ${details.get('email')}`,
        '',
        details.get('message')
      ].join('\n');
      window.location.href = `mailto:support@dannyarvex.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  