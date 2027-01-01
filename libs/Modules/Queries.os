
// Library imports

// Project imports


public namespace Modules
{

    // Orders semantic versions according to SemVer precedence. Build metadata is ignored,
    // stable releases sort after prereleases, and prerelease identifiers are compared
    // numerically or lexically as appropriate.
    public string VersionOrder() const
    {
        var core = "SUBSTRING_INDEX( SUBSTRING_INDEX( version, '+', 1 ), '-', 1 )";
        var prerelease = "CASE
                            WHEN LOCATE( '-', version ) = 0 THEN ''
                            ELSE SUBSTRING_INDEX( SUBSTRING_INDEX( version, '+', 1 ), '-', -1 )
                          END";
        var identifierCount = "CASE
                                  WHEN " + prerelease + " = '' THEN 0
                                  ELSE LENGTH( " + prerelease + " ) - LENGTH( REPLACE( " + prerelease + ", '.', '' ) ) + 1
                                END";

        var order = "CAST( SUBSTRING_INDEX( " + core + ", '.', 1 ) AS UNSIGNED ) DESC,
                     CAST( SUBSTRING_INDEX( SUBSTRING_INDEX( " + core + ", '.', 2 ), '.', -1 ) AS UNSIGNED ) DESC,
                     CAST( SUBSTRING_INDEX( " + core + ", '.', -1 ) AS UNSIGNED ) DESC,
                     CASE WHEN " + prerelease + " = '' THEN 1 ELSE 0 END DESC";

        // A 32-character version can contain at most 16 single-character prerelease identifiers.
        for ( var index = 1; index <= 16; index++ ) {
            var identifier = "CASE
                                WHEN " + index + " > " + identifierCount + " THEN ''
                                ELSE SUBSTRING_INDEX( SUBSTRING_INDEX( " + prerelease + ", '.', " + index + " ), '.', -1 )
                              END";

            order += ",
                     CASE
                         WHEN " + identifier + " = '' THEN '0'
                         WHEN " + identifier + " REGEXP '^[0-9]+$' THEN CONCAT( '1', LPAD( " + identifier + ", 32, '0' ) )
                         ELSE CONCAT( '2', RPAD( " + identifier + ", 32, ' ' ) )
                     END DESC";
        }

        return order;
    }

    // Provides exactly one row per module and architecture: its newest version,
    // with downloads summed up over all versions of that module and architecture
    public string LatestQuery( string filter = "" ) const
    {
        var query = "SELECT * FROM (
                        SELECT name, architecture, version, owner,
                               description, documentation, categories,
                               REGEXP_REPLACE( COALESCE( keywords, '' ), '[[:cntrl:]]', ' ' ) AS keywords,
                               REGEXP_REPLACE( COALESCE( repository, '' ), '[[:cntrl:]]', '' ) AS repository,
                               MIN( added )       OVER ( PARTITION BY name, architecture ) AS added,
                               MAX( last_update ) OVER ( PARTITION BY name, architecture ) AS last_update,
                               SUM( downloads )   OVER ( PARTITION BY name, architecture ) AS downloads,
                               ROW_NUMBER()       OVER ( PARTITION BY name, architecture ORDER BY " + VersionOrder() + " ) AS version_rank
                          FROM modules
                     ) latest WHERE version_rank = 1";

        if ( filter ) {
            query += " AND ( " + filter + " )";
        }

        return query;
    }

    public string SummaryQuery() const
    {
        return "WITH latest AS ( " + LatestQuery() + " )
                SELECT name, architecture, version, owner, description, documentation, categories,
                       keywords, repository,
                       added, last_update, downloads
                  FROM (
                        ( SELECT latest.*, 1 AS list_order,
                                 ROW_NUMBER() OVER ( ORDER BY last_update DESC, name ASC ) AS item_order
                            FROM latest
                           ORDER BY last_update DESC, name ASC
                           LIMIT 10 )
                        UNION ALL
                        ( SELECT latest.*, 2 AS list_order,
                                 ROW_NUMBER() OVER ( ORDER BY downloads DESC, name ASC ) AS item_order
                            FROM latest
                           ORDER BY downloads DESC, name ASC
                           LIMIT 10 )
                        UNION ALL
                        ( SELECT latest.*, 3 AS list_order,
                                 ROW_NUMBER() OVER ( ORDER BY added DESC, name ASC ) AS item_order
                            FROM latest
                           ORDER BY added DESC, name ASC
                           LIMIT 10 )
                  ) summary
                 ORDER BY list_order, item_order";
    }

}
