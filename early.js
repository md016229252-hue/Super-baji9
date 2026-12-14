document.addEventListener('contextmenu', function(e) { e.preventDefault(); });
        document.onkeydown = function(e) {
            if(e.keyCode == 123 || (e.ctrlKey && e.shiftKey && (e.keyCode == 73 || e.keyCode == 74)) || (e.ctrlKey && e.keyCode == 85)) {
                return false;
            }
        };

        // Early auto-login fix: Hide authWrapper immediately if user is already logged in,
        // so the login page doesn't flash for 1-2 seconds during auto-login.
        (function() {
            var savedUID = null;
            try { savedUID = localStorage.getItem('rx_user_uid'); } catch(e) {}
            if (savedUID) {
                // Write a temporary inline style that will be applied before DOM renders
                var earlyStyle = document.createElement('style');
                earlyStyle.textContent = '#authWrapper{display:none!important}#homeWrapper{display:flex!important}';
                document.documentElement.appendChild(earlyStyle);
                // Remove the early style after onload to let JS take over normally
                window.addEventListener('load', function() {
                    setTimeout(function() { earlyStyle.remove(); }, 50);
                });
            }
        })();
