const dns = require('dns');

const hostname = '_mongodb._tcp.cluster0.dsuwc02.mongodb.net';

console.log(`Checking SRV record for: ${hostname}`);

// Test 1: System Default DNS
dns.resolveSrv(hostname, (err, addresses) => {
    if (err) {
        console.error('❌ System DNS Failure:', err.message);
    } else {
        console.log('✅ System DNS Success:', addresses);
    }

    // Test 2: Google DNS (8.8.8.8)
    const resolver = new dns.Resolver();
    resolver.setServers(['8.8.8.8']);
    resolver.resolveSrv(hostname, (err2, addresses2) => {
        if (err2) {
            console.error('❌ Google DNS Failure:', err2.message);
        } else {
            console.log('✅ Google DNS Success:', addresses2);
        }
    });
});
