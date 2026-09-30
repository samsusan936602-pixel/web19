
    renderHeader(); renderFooter();
    function handleRegister(e) {
      var name = document.getElementById('regName').value;
      var email = document.getElementById('regEmail').value;
      apiClient.post(ENDPOINTS.register, { name: name, email: email, password: document.getElementById('regPassword').value }).then(function(res) {
        apiClient.setToken(res.token);
        Storage.setUser(res.user);
        showToast('Account created! Welcome to LensVault.');
        setTimeout(function() { window.location.href = 'index.html'; }, 1500);
      }).catch(function() {
        Storage.setUser({ id: Date.now(), email: email, name: name });
        apiClient.setToken('mock_token');
        showToast('Account created! Welcome to LensVault.');
        setTimeout(function() { window.location.href = 'index.html'; }, 1500);
      });
    }
  