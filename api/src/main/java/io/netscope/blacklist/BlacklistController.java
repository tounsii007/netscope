package io.netscope.blacklist;

import io.netscope.common.errors.ApiException;
import io.netscope.common.BoundedDns;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;
import org.xbill.DNS.*;
import org.xbill.DNS.Record;

import java.net.InetAddress;
import java.util.*;
import java.util.concurrent.*;

/**
 * Queries 30+ well-known DNSBLs (Spamhaus, Barracuda, SpamCop, Mailspike,
 * SpamRats, ...) by reversing the IP and looking up A records. A result
 * (any) means the IP is listed. Purely DNS-based so no API keys required.
 */
@Tag(name = "IP", description = "Queries 30+ well-known DNSBLs by reversing the IP and looking up A records")
@RestController
@RequestMapping("/api/v1/blacklist")
public class BlacklistController {

    // Curated for zone liveness as of 2026. Removed the decommissioned
    // SORBS zones (Proofpoint shut SORBS down June 2024), CBL/abuseat.org
    // (folded into Spamhaus years ago) and dnsbl.manitu.net (closed). Only
    // pure blocklists are included — whitelist/combined zones (e.g. the
    // combined hostkarma zone) are excluded because the aggregator below
    // treats any A record as "listed", which would misclassify a
    // whitelist hit as a bad reputation. Each tool run re-checks these
    // over DNS; there are no API keys or licensing costs.
    private static final List<String> DNSBLS = List.of(
        "zen.spamhaus.org", "bl.spamcop.net", "b.barracudacentral.org",
        "dnsbl-1.uceprotect.net", "dnsbl-2.uceprotect.net", "dnsbl-3.uceprotect.net",
        "psbl.surriel.com", "bl.blocklist.de", "noptr.spamrats.com",
        "spam.spamrats.com", "dyna.spamrats.com", "all.s5h.net",
        "rbl.efnetrbl.org", "truncate.gbudb.net", "bl.mailspike.net",
        "z.mailspike.net", "bl.0spam.org", "dnsbl.dronebl.org",
        "ips.backscatterer.org", "bl.nordspam.com", "black.junkemailfilter.com",
        "dnsbl.justspam.org", "ubl.unsubscore.com", "db.wpbl.info",
        "rbl.interserver.net", "spamsources.fabel.dk", "bl.spameatingmonkey.net",
        "backscatter.spameatingmonkey.net", "dnsbl.spfbl.net", "korea.services.net",
        "virus.rbl.jp", "all.rbl.jp", "short.rbl.jp", "bl.suomispam.net"
    );

    private final ExecutorService exec = Executors.newVirtualThreadPerTaskExecutor();

    @Operation(summary = "Check IPv4 against 30+ public DNSBLs")
    @GetMapping("/{ip}")
    public Map<String, Object> check(@PathVariable String ip) {
        if (!ip.matches("^(\\d{1,3}\\.){3}\\d{1,3}$"))
            throw ApiException.badRequest("only IPv4 supported for DNSBL checks");

        String reversed = reverse(ip);
        long start = System.currentTimeMillis();

        List<CompletableFuture<Map<String, Object>>> futures = DNSBLS.stream()
            .map(bl -> CompletableFuture.supplyAsync(() -> query(bl, reversed), exec))
            .toList();

        // Hard cap on the *whole batch* — even if every DNSBL is a tarpit,
        // the request returns within ~5 s. Per-query timeout in BoundedDns
        // already bounds each future at ~3 s; this is a belt-and-braces
        // ceiling for the aggregator.
        List<Map<String, Object>> results = futures.stream()
            .map(f -> {
                try { return f.get(5, TimeUnit.SECONDS); }
                catch (Exception e) {
                    Map<String, Object> err = new LinkedHashMap<>();
                    err.put("listed", false);
                    err.put("error", "timeout");
                    return err;
                }
            })
            .toList();
        long listed = results.stream().filter(r -> Boolean.TRUE.equals(r.get("listed"))).count();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("ip", ip);
        out.put("totalChecked", DNSBLS.size());
        out.put("listedCount", listed);
        out.put("clean", listed == 0);
        out.put("reputationScore", (int) Math.round(100.0 * (DNSBLS.size() - listed) / DNSBLS.size()));
        out.put("durationMs", System.currentTimeMillis() - start);
        out.put("results", results);
        return out;
    }

    private String reverse(String ip) {
        String[] parts = ip.split("\\.");
        return parts[3] + "." + parts[2] + "." + parts[1] + "." + parts[0];
    }

    private Map<String, Object> query(String bl, String reversed) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("list", bl);
        try {
            // Bounded DNS lookup — never blocks more than ~3 s per query.
            Record[] recs = BoundedDns.run(reversed + "." + bl, Type.A);
            if (recs != null && recs.length > 0) {
                r.put("listed", true);
                List<String> codes = new ArrayList<>();
                for (Record rec : recs) codes.add(rec.rdataToString());
                r.put("responseCodes", codes);
            } else {
                r.put("listed", false);
            }
        } catch (Exception e) {
            r.put("listed", false);
            r.put("error", e.getClass().getSimpleName());
        }
        return r;
    }
}
