
// Library imports

// Project imports


public namespace Modules
{

    // Orders version strings numerically ("0.10.0" is newer than "0.9.0"), which a plain string comparison gets wrong
    public string VersionOrder() const
    {
        return "CAST( SUBSTRING_INDEX( version, '.', 1 ) AS UNSIGNED ) DESC,
                CAST( SUBSTRING_INDEX( SUBSTRING_INDEX( CONCAT( version, '.0.0' ), '.', 2 ), '.', -1 ) AS UNSIGNED ) DESC,
                CAST( SUBSTRING_INDEX( SUBSTRING_INDEX( CONCAT( version, '.0.0' ), '.', 3 ), '.', -1 ) AS UNSIGNED ) DESC,
                version DESC";
    }

    // Provides exactly one row per module: its newest version, with downloads summed up over all versions
    public string LatestQuery( string filter = "" ) const
    {
        var query = "SELECT * FROM (
                        SELECT name, architecture, version, owner,
                               REGEXP_REPLACE( COALESCE( keywords, '' ), '[[:cntrl:]]', ' ' ) AS keywords,
                               REGEXP_REPLACE( COALESCE( repository, '' ), '[[:cntrl:]]', '' ) AS repository,
                               MIN( added )       OVER ( PARTITION BY name ) AS added,
                               MAX( last_update ) OVER ( PARTITION BY name ) AS last_update,
                               SUM( downloads )   OVER ( PARTITION BY name ) AS downloads,
                               ROW_NUMBER()       OVER ( PARTITION BY name ORDER BY " + VersionOrder() + " ) AS version_rank
                          FROM modules
                     ) latest WHERE version_rank = 1";

        if ( filter ) {
            query += " AND ( " + filter + " )";
        }

        return query;
    }

}
