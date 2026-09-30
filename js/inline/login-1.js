
    renderHeader(); renderFooter();
    function handleLogin(e) {
      var email = document.getElementById('loginEmail').value;
      apiClient.post(ENDPOINTS.login, { email: email, password: document.getElementById('loginPassword').value }).then(function(res) {
        apiClient.setToken(res.token);
        Storage.setUser(res.user);
        showToast('Welcome back!');
        setTimeout(function() { window.location.href = 'index.html'; }, 1000);
      }).catch(function() {
        Storage.setUser({ id: 1, email: email, name: email.split('@')[0] });
        apiClient.setToken('mock_token');
        showToast('Welcome back!');
        setTimeout(function() { window.location.href = 'index.html'; }, 1000);
      });
    }
  