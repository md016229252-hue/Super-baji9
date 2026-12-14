// Splash/loading image must never block login/register page: force hide after 3 seconds from page parse.
        (function(){
            function forceHideSplash(){
                var splashFrame = document.getElementById('splashFrame');
                if (!splashFrame) return;
                splashFrame.classList.add('hide');
                setTimeout(function(){ if (splashFrame && splashFrame.parentNode) splashFrame.parentNode.removeChild(splashFrame); }, 500);
            }
            window.__forceHideSplash = forceHideSplash;
            setTimeout(forceHideSplash, 3000);
        })();
