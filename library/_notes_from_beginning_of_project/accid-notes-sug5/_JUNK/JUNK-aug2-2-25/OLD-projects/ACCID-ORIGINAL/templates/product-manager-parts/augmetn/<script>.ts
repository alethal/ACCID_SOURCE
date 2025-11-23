<script>
document.addEventListener('DOMContentLoaded', () => {
  fetch('/.drop', { method: 'HEAD' })
    .then(response => {
      if (response.ok) {
        document.getElementById('site-demo-banner').style.display = 'block';
        document.getElementById('accid-project-manager-console').style.display = 'none';
         // Load demo config or use defaults
        loadDemoConfig();
      }
    })
    .catch(err => {
      console.error('Demo‐mode check failed:', err);
    });
});

</script>
